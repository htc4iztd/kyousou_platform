import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Typography,
  Box,
  Paper,
  Button,
  Chip,
  Avatar,
  AvatarGroup,
  Tooltip,
  CircularProgress,
  Alert,
  Divider,
  Grid,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  TextField,
  IconButton,
} from '@mui/material';
import {
  ThumbUp as ThumbUpIcon,
  Group as GroupIcon,
  Edit as EditIcon,
  Person as PersonIcon,
  CalendarToday as CalendarTodayIcon,
  Send as SendIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';

interface TeamMember {
  id: number;
  user: {
    id: number;
    full_name: string;
  };
  role: string;
  created_at: string;
}

interface BRPComment {
  id: number;
  user: { id: number; full_name: string };
  content: string;
  created_at: string;
}

interface BusinessReformProposal {
  id: number;
  title: string;
  description: string;
  creator_name: string;
  creator_id: number;
  vote_count: number;
  is_selected: boolean;
  created_at: string;
  // 追加フィールド（バックエンドスキーマ準拠）
  current_situation?: string;
  problem_analysis?: string;
  proposed_solution?: string;
  expected_benefits?: string;
  implementation_approach?: string;
  required_resources?: string;
  timeline?: string;
  risk_assessment?: string;
  success_metrics?: string;

  has_voted?: boolean;
  team_members?: TeamMember[];
  comments?: BRPComment[];
}

export default function BusinessReformProposalDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [proposal, setProposal] = useState<BusinessReformProposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    setIsAuthenticated(true);
  }, [router]);

  useEffect(() => {
    if (!isAuthenticated || !id) return;
    (async () => {
      try {
        const token = localStorage.getItem('token')!;
        // 現在ユーザーID（Me）
        try {
          const meRes = await fetch('/api/users/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (meRes.ok) {
            const me = await meRes.json();
            setCurrentUserId(me.id);
          }
        } catch {
          // noop
        }

        // 詳細
        const detailRes = await fetch(`/api/business-reform-proposals/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (detailRes.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
          return;
        }
        if (!detailRes.ok) throw new Error(`HTTP ${detailRes.status}`);
        const data = await detailRes.json();

        // 付随情報
        const [voteRes, teamRes] = await Promise.all([
          fetch(`/api/business-reform-proposals/${id}/user-vote`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`/api/business-reform-proposals/${id}/team`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);
        const hasVoted = voteRes.ok ? await voteRes.json() : false;
        const teamMembers = teamRes.ok ? await teamRes.json() : [];

        setProposal({
          ...data,
          has_voted: hasVoted,
          team_members: teamMembers,
          comments: data.comments ?? [],
        });
      } catch (e) {
        console.error(e);
        setError('業務改革案の取得に失敗しました');
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, id, router]);

  const handleVote = async () => {
    if (!proposal) return;
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    const isVoting = !proposal.has_voted;
    try {
      const res = await fetch(`/api/business-reform-proposals/${id}/vote`, {
        method: isVoting ? 'POST' : 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setProposal(prev =>
        prev
          ? {
              ...prev,
              vote_count: prev.vote_count + (isVoting ? 1 : -1),
              has_voted: isVoting,
            }
          : prev
      );
    } catch (e) {
      console.error(e);
      setError('投票処理に失敗しました');
    }
  };

  const handleJoinTeam = async () => {
    try {
      const token = localStorage.getItem('token')!;
      const response = await fetch(`/api/business-reform-proposals/${id}/team`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ role: 'business' }),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.detail || 'Failed to join team');
      }
      // 再読込
      const refresh = await fetch(`/api/business-reform-proposals/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (refresh.ok) {
        const data = await refresh.json();
        setProposal(prev =>
          prev ? { ...prev, team_members: data.team_members ?? prev.team_members } : prev
        );
      }
      alert('チームに参加しました！');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'チーム参加に失敗しました');
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim() || commentLoading || !id) return;
    setCommentLoading(true);
    try {
      const token = localStorage.getItem('token')!;
      const res = await fetch(`/api/business-reform-proposals/${id}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const created = await res.json();
      setProposal(prev =>
        prev ? { ...prev, comments: [created, ...(prev.comments ?? [])] } : prev
      );
      setNewComment('');
    } catch (e) {
      console.error(e);
      setError('コメント投稿に失敗しました');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!id) return;
    if (!confirm('このコメントを削除しますか？')) return;
    try {
      const token = localStorage.getItem('token')!;
      const res = await fetch(`/api/business-reform-proposals/${id}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
      setProposal(prev =>
        prev ? { ...prev, comments: (prev.comments ?? []).filter(c => c.id !== commentId) } : prev
      );
    } catch (e) {
      console.error(e);
      setError('コメント削除に失敗しました');
    }
  };

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (!proposal) {
    return <Alert severity="error">業務改革案が見つかりません</Alert>;
  }

  const isCreator = currentUserId === proposal.creator_id;

  return (
    <div>
      {/* 上部ナビ */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">業務改革案　詳細</Typography>
        <Box>
          <Button variant="outlined" onClick={() => router.push('/business-plans')} sx={{ mr: 2 }}>
            一覧に戻る
          </Button>
          {isCreator && (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => router.push(`/business-reform-proposals/edit/${id}`)}
            >
              編集
            </Button>
          )}
        </Box>
      </Box>

      {/* 本文コンテナ（BP詳細準拠：Paper） */}
      <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
        {/* タイトルとステータス/アクション */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h5" component="h1">
            {proposal.title}
          </Typography>
          <Box display="flex" gap={1}>
            <Chip label="業務改革案" color="secondary" size="small" />
            {proposal.is_selected && (
              <Tooltip title="PoCフェーズに選定されました">
                <Chip label="選定済" color="success" size="small" />
              </Tooltip>
            )}
            <Button
              variant={proposal.has_voted ? 'outlined' : 'contained'}
              startIcon={<ThumbUpIcon />}
              onClick={handleVote}
            >
              {proposal.has_voted ? '取消し' : '投票'} ({proposal.vote_count})
            </Button>
            <Button startIcon={<GroupIcon />} onClick={handleJoinTeam}>
              チームに参加
            </Button>
          </Box>
        </Box>

        {/* メタ情報（BP詳細準拠の見た目） */}
        <Box display="flex" alignItems="center" mb={3}>
          <PersonIcon fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mr: 3 }}>
            {proposal.creator_name}
          </Typography>
          <CalendarTodayIcon fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="body2" color="text.secondary">
            提出日: {new Date(proposal.created_at).toLocaleDateString()}
          </Typography>
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* 本文セクション（見出し h6 + paragraph + pre-line） */}
        <Grid container spacing={4}>
          <Grid item xs={12}>
            <Typography variant="h6">説明</Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {proposal.description}
            </Typography>
          </Grid>

          {proposal.current_situation && (
            <Grid item xs={12}>
              <Typography variant="h6">現状</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.current_situation}
              </Typography>
            </Grid>
          )}

          {proposal.problem_analysis && (
            <Grid item xs={12}>
              <Typography variant="h6">課題分析</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.problem_analysis}
              </Typography>
            </Grid>
          )}

          {proposal.proposed_solution && (
            <Grid item xs={12}>
              <Typography variant="h6">提案する解決策</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.proposed_solution}
              </Typography>
            </Grid>
          )}

          {proposal.expected_benefits && (
            <Grid item xs={12}>
              <Typography variant="h6">期待される効果</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.expected_benefits}
              </Typography>
            </Grid>
          )}

          {proposal.implementation_approach && (
            <Grid item xs={12}>
              <Typography variant="h6">実施アプローチ</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.implementation_approach}
              </Typography>
            </Grid>
          )}

          {proposal.required_resources && (
            <Grid item xs={12}>
              <Typography variant="h6">必要なリソース</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.required_resources}
              </Typography>
            </Grid>
          )}

          {proposal.timeline && (
            <Grid item xs={12}>
              <Typography variant="h6">タイムライン</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.timeline}
              </Typography>
            </Grid>
          )}

          {proposal.risk_assessment && (
            <Grid item xs={12}>
              <Typography variant="h6">リスク評価</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.risk_assessment}
              </Typography>
            </Grid>
          )}

          {proposal.success_metrics && (
            <Grid item xs={12}>
              <Typography variant="h6">成功指標</Typography>
              <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
                {proposal.success_metrics}
              </Typography>
            </Grid>
          )}
        </Grid>

        {/* チーム情報 */}
        {proposal.team_members && proposal.team_members.length > 0 && (
          <Box mt={3}>
            <Box display="flex" alignItems="center" mb={1}>
              <GroupIcon fontSize="small" color="action" sx={{ mr: 1 }} />
              <Typography variant="subtitle2" color="text.secondary">
                チームメンバー ({proposal.team_members.length})
              </Typography>
            </Box>
            <AvatarGroup max={6}>
              {proposal.team_members.map((member) => (
                <Tooltip key={member.id} title={`${member.user.full_name} (${member.role})`}>
                  <Avatar sx={{ width: 32, height: 32 }}>
                    {member.user.full_name.charAt(0)}
                  </Avatar>
                </Tooltip>
              ))}
            </AvatarGroup>
          </Box>
        )}
      </Paper>

      {/* コメント投稿フォーム */}
      <Typography variant="h6" gutterBottom>
        コメント
      </Typography>
      <Paper elevation={2} sx={{ mb: 3, p: 2 }}>
        <Box display="flex" gap={1}>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="コメントを入力してください..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            disabled={commentLoading}
          />
          <IconButton
            color="primary"
            onClick={handleSubmitComment}
            disabled={!newComment.trim() || commentLoading}
            sx={{ alignSelf: 'flex-end' }}
          >
            <SendIcon />
          </IconButton>
        </Box>
      </Paper>

      {/* コメント一覧 */}
      <Typography variant="h6" gutterBottom>
        コメント一覧 ({(proposal.comments ?? []).length})
      </Typography>
      <Paper elevation={2} sx={{ mb: 4, p: 2 }}>
        <List>
          {(proposal.comments ?? []).length > 0 ? (
            (proposal.comments ?? []).map((c) => (
              <ListItem key={c.id} divider>
                <ListItemIcon>
                  <PersonIcon />
                </ListItemIcon>
                <ListItemText
                  primary={c.user.full_name}
                  secondary={
                    <>
                      <Typography component="span" variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                        {c.content}
                      </Typography>
                      <br />
                      <Typography component="span" variant="caption" color="text.secondary">
                        {new Date(c.created_at).toLocaleString()}
                      </Typography>
                    </>
                  }
                />
                {(currentUserId === c.user.id || isCreator) && (
                  <IconButton
                    edge="end"
                    aria-label="delete"
                    onClick={() => handleDeleteComment(c.id)}
                    size="small"
                    color="error"
                  >
                    <DeleteIcon />
                  </IconButton>
                )}
              </ListItem>
            ))
          ) : (
            <Typography>コメントはまだありません</Typography>
          )}
        </List>
      </Paper>
    </div>
  );
}
