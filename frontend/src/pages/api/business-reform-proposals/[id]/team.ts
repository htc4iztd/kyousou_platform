// src/pages/api/business-reform-proposals/[id]/team.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const { method, headers } = req;
  
  const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-reform-proposals/${id}/team`;

  const fetchOptions: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: headers.authorization || '',
    },
  };

  // Only add body for non-GET requests
  if (method !== 'GET' && req.body) {
    fetchOptions.body = JSON.stringify(req.body);
  }

  try {
    const apiRes = await fetch(url, fetchOptions);
    const data = await apiRes.json();
    res.status(apiRes.status).json(data);
  } catch (error) {
    console.error('Error proxying request to backend:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
