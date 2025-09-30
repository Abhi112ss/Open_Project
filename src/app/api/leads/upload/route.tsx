import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Lead from '@/models/Lead';
import Agent from '@/models/Agent';
import { authenticateRequest } from '@/lib/auth';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { distributLeadsEqually, validateLeadData, formatPhoneNumber } from '@/lib/utils';

// +++ FIX: STEP 1 - DEFINE THE TYPE +++
// Define the shape of a single row from the CSV/XLSX file
type RawLeadData = {
  FirstName: string;
  Phone: string;
  Notes?: string;
  [key: string]: unknown;
};

export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const fileName = file.name.toLowerCase();
    const buffer = await file.arrayBuffer();
    
    // +++ FIX: STEP 2 - APPLY THE TYPE +++
    let parsedData: RawLeadData[] = [];

    if (fileName.endsWith('.csv')) {
      const text = new TextDecoder().decode(buffer);
      // PapaParse data is an array of objects when header is true
      const result = Papa.parse<RawLeadData>(text, { header: true, skipEmptyLines: true });
      parsedData = result.data;
    } else if (fileName.endsWith('.xlsx') || fileName.endsWith('.xls')) {
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      parsedData = XLSX.utils.sheet_to_json<RawLeadData>(worksheet);
    } else {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload CSV, XLSX, or XLS' },
        { status: 400 }
      );
    }

    // Now, when you use `leadData` below, TypeScript knows its shape!
    const validLeads = parsedData.filter(validateLeadData);

    if (validLeads.length === 0) {
      return NextResponse.json(
        { error: 'No valid leads found in file' },
        { status: 400 }
      );
    }

    const activeAgents = await Agent.find({ isActive: true }).limit(5).sort({ createdAt: 1 });

    if (activeAgents.length === 0) {
      return NextResponse.json(
        { error: 'No active agents available for lead distribution' },
        { status: 400 }
      );
    }

    const distributedLeads = distributLeadsEqually(validLeads, activeAgents.length);

    const createdLeads = [];
    const agentLeadsCount: { [key: string]: number } = {};

    for (let i = 0; i < activeAgents.length; i++) {
      const agent = activeAgents[i];
      const agentLeads = distributedLeads[i];

      for (const leadData of agentLeads) {
        const lead = await Lead.create({
          firstName: leadData.FirstName.trim(), // Autocomplete will work here!
          phone: formatPhoneNumber(leadData.Phone), // And here!
          notes: leadData.Notes || '',
          agentId: agent._id,
          status: 'new',
        });
        createdLeads.push(lead);
      }

      agentLeadsCount[agent._id.toString()] = agentLeads.length;
      agent.leadsCount += agentLeads.length;
      await agent.save();
    }

    return NextResponse.json({
      success: true,
      message: `Successfully distributed ${createdLeads.length} leads among ${activeAgents.length} agents`,
      stats: {
        totalLeads: createdLeads.length,
        agentsUsed: activeAgents.length,
        distribution: agentLeadsCount,
      },
    });
  } catch (error) {
    console.error('Upload leads error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}