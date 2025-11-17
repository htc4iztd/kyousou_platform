import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { method, query, headers, body } = req;
  const id = query.id as string;

  if (!id) {
    return res.status(400).json({ error: 'Missing proposal id' });
  }

  const token = headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
  const url = `${baseUrl}/business-reform-proposals/${encodeURIComponent(id)}/comments`;

  switch (method) {
    case 'POST': {
      try {
        const apiRes = await fetch(url, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        });

        const data = await apiRes.json().catch(() => ({}));
        return res.status(apiRes.status).json(data);
      } catch (e: any) {
        return res.status(500).json({ error: e?.message || 'Internal server error' });
      }
    }

    default: {
      res.setHeader('Allow', ['POST']);
      return res.status(405).json({ error: `Method ${method} Not Allowed` });
    }
  }
}
