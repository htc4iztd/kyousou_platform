// src/pages/api/business-reform-proposals/[id]/user-vote.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  const authHeader = req.headers.authorization || '';
  const { method, headers } = req;
  
  // ユーザーの投票状況を確認するためのエンドポイント
  // バックエンドに専用エンドポイントがない場合は、投票一覧から判定
  const url = `${process.env.NEXT_PUBLIC_API_BASE_URL}/business-reform-proposals/${id}`;

  try {
    const apiRes = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: headers.authorization || '',
      },
    });

    if (!apiRes.ok) {
      return res.status(apiRes.status).json({ error: 'Failed to fetch proposal details' });
    }

    const proposalData = await apiRes.json();
    
    // 現在のユーザーIDを取得するため、トークンをデコード
    const token = headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    // JWTトークンから簡易的にユーザーIDを取得（本来はバックエンドで検証すべき）
    try {
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      const currentUserId = payload.user_id;
      
      // 投票一覧から現在のユーザーの投票を確認
      const hasVoted = proposalData.votes?.some((vote: any) => vote.user_id === currentUserId) || false;
      
      res.status(200).json(hasVoted);
    } catch (tokenError) {
      res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}
