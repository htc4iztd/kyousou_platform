import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const authHeader = req.headers.authorization || '';
  const { method, headers, body } = req;

  const url = new URL(`${process.env.NEXT_PUBLIC_API_BASE_URL}/assets/`);

  const apiRes = await fetch(url.toString(), {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: headers.authorization || '',
    },
    ...(method === 'GET' ? {} : { body: JSON.stringify(body) }),
  });

  const data = await apiRes.json();
  res.status(apiRes.status).json(data);
}
