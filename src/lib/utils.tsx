interface LeadRow {
  FirstName?: string;
  Phone?: string;
  Notes?: string;
  [key: string]: unknown;
}

export function distributLeadsEqually<T>(leads: T[], agentCount: number): T[][] {
  const distribution: T[][] = Array.from({ length: agentCount }, () => []);
  
  leads.forEach((lead, index) => {
    const agentIndex = index % agentCount;
    distribution[agentIndex].push(lead);
  });

  return distribution;
}

export function validateLeadData(row: LeadRow): boolean {
  return Boolean(
    row.FirstName &&
    row.Phone &&
    typeof row.FirstName === 'string' &&
    typeof row.Phone === 'string'
  );
}

export function formatPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}