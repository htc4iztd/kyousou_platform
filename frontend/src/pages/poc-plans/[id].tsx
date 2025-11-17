import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Typography,
  Box,
  Paper,
  Grid,
  Button,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Snackbar,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Avatar,
  AvatarGroup,
  Tooltip,
  TextField,
  IconButton,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Person as PersonIcon,
  CalendarToday as CalendarTodayIcon,
  Code as CodeIcon,
  Description as DescriptionIcon,
  Group as GroupIcon,
  Edit as EditIcon,
  Send as SendIcon,
  ThumbUp as ThumbUpIcon,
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

interface Comment {
  id: number;
  user: { id: number; full_name: string };
  content: string;
  created_at: string;
}

interface PoCPlan {
  id: number;
  title: string;
  description: string;
  technical_requirements: string;
  implementation_details: string;
  timeline: string;
  resources_needed: string;
  expected_outcomes: string;
  creator: {
    id: number;
    full_name: string;
  };
  business_plan_id: number | null;
  business_plan?: {
    id: number;
    title: string;
  };
  is_technical_only: boolean;
  team_members: TeamMember[];
  team_member_count: number;
  comments: Comment[];
  vote_count?: number;
  has_voted?: boolean;
  created_at: string;
  updated_at?: string;
}

export default function PoCPlanDetail() {
  const router = useRouter();
  const { id } = router.query;
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pocPlan, setPoCPlan] = useState<PoCPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false); // In a real app, this would be determined by user role
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    setIsAuthenticated(true);
    setIsAdmin(true); // デモ用に管理者権限を付与
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      // 一般的なJWTのsub/ユーザーid候補を拾う
      setCurrentUserId(payload.user_id ?? payload.sub ?? payload.id ?? null);
    } catch (e) {
      // noop
    }
  }, [router]);

  useEffect(() => {
    if (isAuthenticated && id) {
      const fetchPoCPlan = async () => {
        try {
          const token = localStorage.getItem('token');
          const [planResponse, voteResponse] = await Promise.all([
            fetch(`/api/poc-plans/${id}`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`/api/poc-plans/${id}/user-vote`, {
              headers: { Authorization: `Bearer ${token}` },
            })
          ]);
          
          if (planResponse.status === 401) {
            localStorage.removeItem('token');
            router.push('/login');
            return;
          }
          if (!planResponse.ok) {
            throw new Error('Failed to fetch PoC plan');
          }
          
          const data = await planResponse.json();
          const hasVoted = voteResponse.ok ? await voteResponse.json() : false;
          
          setPoCPlan({
            ...data,
            comments: data.comments ?? [],
            has_voted: hasVoted,
            vote_count: data.vote_count || 0,
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
          setLoading(false);
        }
      };
      fetchPoCPlan();
    }
  }, [isAuthenticated, id]);

  const handleJoinTeam = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/poc-plans/${id}/team`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          poc_plan_id: Number(id),
          role: 'technical'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.detail || 'Failed to join team');
      }

      // Refresh the PoC plan to show updated team membership
      const updatedResponse = await fetch(`/api/poc-plans/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      
      if (updatedResponse.ok) {
        const updatedData = await updatedResponse.json();
        setPoCPlan(updatedData);
      }

      setJoinSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    }
  };

  const handleVote = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    if (!pocPlan) return;

    const isVoting = !pocPlan.has_voted;
    const method = isVoting ? 'POST' : 'DELETE';

    try {
      const res = await fetch(`/api/poc-plans/${id}/vote`, {
        method,
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      // 投票/投票取り消し成功時にローカル状態を更新
      setPoCPlan({
        ...pocPlan,
        vote_count: (pocPlan.vote_count || 0) + (isVoting ? 1 : -1),
        has_voted: isVoting
      });
    } catch (err) {
      console.error('投票処理に失敗しました:', err);
      setError('投票処理に失敗しました');
    }
  };

  // コメント投稿処理
  const handleSubmitComment = async () => {
    if (!newComment.trim() || commentLoading) return;
    setCommentLoading(true);
    const token = localStorage.getItem('token')!;
    try {
      const res = await fetch(`/api/poc-plans/${id}/comments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: newComment.trim() }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const newCommentData = await res.json();
      
      // コメント一覧を更新
      setPoCPlan({
        ...pocPlan!,
        comments: [newCommentData, ...(pocPlan?.comments ?? [])],
      });
      setNewComment('');
      setSuccessMessage('コメントを投稿しました');
      setJoinSuccess(true);
    } catch (e) {
      console.error(e);
      setError('コメント投稿に失敗しました');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm('このコメントを削除しますか？')) return;
    const token = localStorage.getItem('token')!;
    try {
      const res = await fetch(`/api/poc-plans/${id}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
      setPoCPlan(prev =>
        prev ? { ...prev, comments: prev.comments.filter(c => c.id !== commentId) } : prev
      );
      setSuccessMessage('コメントを削除しました');
      setJoinSuccess(true);
    } catch (e) {
      console.error(e);
      setError('コメント削除に失敗しました');
    }
  };

  if (!isAuthenticated || loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="80vh">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box mt={4}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  if (!pocPlan) {
    return (
      <Box mt={4}>
        <Alert severity="error">PoC plan not found</Alert>
      </Box>
    );
  }

  return (
    <div>
      <Box display="flex" alignItems="center" mb={3}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => router.push('/poc-plans')}
          sx={{ mr: 2 }}
        >
          Back to PoC Plans
        </Button>
        <Typography variant="h4" component="h1" className="page-title" sx={{ flexGrow: 1 }}>
          PoCプランの詳細
        </Typography>
        {isAdmin && (
          <Button
            variant="outlined"
            color="primary"
            startIcon={<EditIcon />}
            onClick={() => router.push(`/poc-plans/edit/${pocPlan.id}`)}
          >
            Edit
          </Button>
        )}
      </Box>

      <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Typography variant="h5" component="h2" gutterBottom>
            {pocPlan.title}
          </Typography>
          <Tooltip title={pocPlan.is_technical_only ? "Technical-only project" : "Business-related project"}>
            <Chip
              icon={pocPlan.is_technical_only ? <CodeIcon /> : <DescriptionIcon />}
              label={pocPlan.is_technical_only ? "Technical" : "Business"}
              color={pocPlan.is_technical_only ? "secondary" : "primary"}
            />
          </Tooltip>
        </Box>

        <Box display="flex" alignItems="center" mb={2}>
          <PersonIcon fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ mr: 3 }}>
            {pocPlan.creator.full_name}
          </Typography>
          <CalendarTodayIcon fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="body2" color="text.secondary">
            Submitted on {new Date(pocPlan.created_at).toLocaleDateString()}
          </Typography>
        </Box>

        {pocPlan.business_plan_id && pocPlan.business_plan && (
          <Box mb={2}>
            <Button
              variant="outlined"
              size="small"
              onClick={() => router.push(`/business-plans/${pocPlan.business_plan_id}`)}
            >
              Based on: {pocPlan.business_plan.title}
            </Button>
          </Box>
        )}

        <Box display="flex" alignItems="center" mb={3}>
          <GroupIcon fontSize="small" sx={{ mr: 1 }} />
          <Typography variant="body2" sx={{ mr: 2 }}>
            Team Members ({pocPlan.team_members.length}):
          </Typography>
          <AvatarGroup max={5}>
            {pocPlan.team_members.map((member) => (
              <Tooltip key={member.id} title={`${member.user.full_name} (${member.role})`}>
                <Avatar sx={{ width: 32, height: 32 }}>
                  {member.user.full_name.charAt(0)}
                </Avatar>
              </Tooltip>
            ))}
          </AvatarGroup>
          <Box sx={{ ml: 'auto', display: 'flex', gap: 1 }}>
            <Button
              variant={pocPlan.has_voted ? 'outlined' : 'contained'}
              startIcon={<ThumbUpIcon />}
              onClick={handleVote}
            >
              {pocPlan.has_voted ? '取消し' : '投票'} ({pocPlan.vote_count || 0})
            </Button>
            <Button
              variant="contained"
              color="primary"
              startIcon={<GroupIcon />}
              onClick={handleJoinTeam}
            >
              Join Team
            </Button>
          </Box>
        </Box>

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={4}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              説明
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.description}
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              技術要件
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.technical_requirements}
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              実装アプローチ
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.implementation_details}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              タイムライン
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.timeline}
            </Typography>
          </Grid>

          <Grid item xs={12} md={6}>
            <Typography variant="h6" gutterBottom>
              必要なリソース
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.resources_needed}
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              期待される成果
            </Typography>
            <Typography variant="body1" paragraph sx={{ whiteSpace: 'pre-line' }}>
              {pocPlan.expected_outcomes}
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* コメント投稿フォーム */}
      <Typography variant="h6" gutterBottom>Add Comment</Typography>
      <Paper elevation={2} sx={{ mb: 4, p: 2 }}>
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
      <Typography variant="h6" gutterBottom>Comments ({pocPlan.comments.length})</Typography>
      <Paper elevation={2} sx={{ mb: 4, p: 2 }}>
        <List>
          {pocPlan.comments.length > 0 ? (
            pocPlan.comments.map((c) => (
              <ListItem key={c.id} divider>
                <ListItemIcon><PersonIcon /></ListItemIcon>
                <ListItemText
                  primary={c.user.full_name}
                  secondary={
                    <>
                      <Typography component="span" variant="body2">
                        {c.content}
                      </Typography>
                      <br />
                      <Typography component="span" variant="caption" color="text.secondary">
                        {new Date(c.created_at).toLocaleString()}
                      </Typography>
                    </>
                  }
                />
                {(currentUserId === c.user.id || isAdmin) && (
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

      <Snackbar
        open={joinSuccess}
        autoHideDuration={3000}
        onClose={() => setJoinSuccess(false)}
      >
        <Alert onClose={() => setJoinSuccess(false)} severity="success">
          Team join request submitted successfully!
        </Alert>
      </Snackbar>
    </div>
  );
}
