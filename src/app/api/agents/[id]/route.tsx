import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/mongodb';
import Agent from '@/models/Agent';
import Lead from '@/models/Lead';
import { authenticateRequest } from '@/lib/auth';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Await params in Next.js 15+
    const params = await context.params;
    
    await connectDB();
    const body = await req.json();
    const { name, email, phone, password, isActive } = body;

    const agent = await Agent.findById(params.id);
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    if (name) agent.name = name;
    if (email) agent.email = email.toLowerCase();
    if (phone) agent.phone = phone;
    if (typeof isActive === 'boolean') agent.isActive = isActive;

    if (password) {
      agent.password = await bcrypt.hash(password, 10);
    }

    await agent.save();

    const agentResponse = agent.toObject();
    delete agentResponse.password;

    return NextResponse.json({ success: true, agent: agentResponse });
  } catch (error) {
    console.error('Update agent error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Await params in Next.js 15+
    const params = await context.params;
    
    await connectDB();

    const agent = await Agent.findById(params.id);
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    await Lead.deleteMany({ agentId: params.id });
    await Agent.findByIdAndDelete(params.id);

    return NextResponse.json({
      success: true,
      message: 'Agent and associated leads deleted',
    });
  } catch (error) {
    console.error('Delete agent error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
