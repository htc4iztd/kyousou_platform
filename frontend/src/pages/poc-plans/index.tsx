import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Typography,
  Button,
  Box,
  Card,
  CardContent,
  CardActions,
  Grid,
  TextField,
  InputAdornment,
  IconButton,
  Tabs,
  Tab,
  Chip,
  Tooltip,
  Avatar,
  AvatarGroup,
} from '@mui/material';
import {
  Search as SearchIcon,
  Add as AddIcon,
  Group as GroupIcon,
  Code as CodeIcon,
  Description as DescriptionIcon,
  ThumbUp as ThumbUpIcon,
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

interface PoCPlan {
  id: number;
  title: string;
  description: string;
  technical_requirements: string;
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
  vote_count?: number;
  has_voted?: boolean;
  created_at: string;
  updated_at?: string;
}

export default function PoCPlans() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pocPlans, setPoCPlans] = useState<PoCPlan[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPoCPlans();
    }
  }, [isAuthenticated, searchTerm, tabValue]);

  const fetchPoCPlans = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams();
      
      if (searchTerm) {
        queryParams.append('search', searchTerm);
      }
      
      if (tabValue === 1) {
        queryParams.append('technical_only', 'false');
      } else if (tabValue === 2) {
        queryParams.append('technical_only', 'true');
      }

      const response = await fetch(`/api/poc-plans?${queryParams}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch PoC plans');
      }

      const data = await response.json();
      
      // 各プランの投票済み状態を取得
      const plansWithVoteStatus = await Promise.all(
        data.map(async (plan: PoCPlan) => {
          try {
            const voteRes = await fetch(`/api/poc-plans/${plan.id}/user-vote`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const hasVoted = voteRes.ok ? await voteRes.json() : false;
            return { ...plan, has_voted: hasVoted, vote_count: plan.vote_count || 0 };
          } catch (err) {
            console.error(`Failed to get vote status for plan ${plan.id}:`, err);
            return { ...plan, has_voted: false, vote_count: plan.vote_count || 0 };
          }
        })
      );
      
      setPoCPlans(plansWithVoteStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleVote = async (id: number) => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    const plan = pocPlans.find(p => p.id === id);
    if (!plan) return;

    const isVoting = !plan.has_voted;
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
      setPoCPlans((plans) =>
        plans.map((p) =>
          p.id === id 
            ? { 
                ...p, 
                vote_count: (p.vote_count || 0) + (isVoting ? 1 : -1),
                has_voted: isVoting
              } 
            : p
        )
      );
    } catch (err) {
      console.error('投票処理に失敗しました:', err);
      setError('投票処理に失敗しました');
    }
  };

  const handleJoinTeam = async (id: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/poc-plans/${id}/team`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'technical'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.detail || 'Failed to join team');
      }

      // Refresh the PoC plans to show updated team membership
      await fetchPoCPlans();
      alert('チームに参加しました！');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'チーム参加に失敗しました');
    }
  };

  const filteredPlans = pocPlans.filter((plan) => {
    const matchesSearch = plan.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      plan.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (tabValue === 0) return matchesSearch; // All
    if (tabValue === 1) return matchesSearch && !plan.is_technical_only; // Business-related
    if (tabValue === 2) return matchesSearch && plan.is_technical_only; // Technical-only
    
    return matchesSearch;
  });

  if (!isAuthenticated) {
    return null; // Will redirect to login
  }

  return (
    <div>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1" className="page-title">
          PoCプラン
        </Typography>
        <Button
          variant="contained"
          color="primary"
          startIcon={<AddIcon />}
          onClick={() => router.push('/poc-plans/create')}
        >
          新規PoC提出
        </Button>
      </Box>

      <Box mb={3}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="PoCプランを検索..."
          value={searchTerm}
          onChange={handleSearchChange}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Box mb={3}>
        <Tabs value={tabValue} onChange={handleTabChange} aria-label="poc plan tabs">
          <Tab label="すべてのプラン" />
          <Tab label="ビジネスチャレンジからの引継ぎ案件" />
          <Tab label="テックチャレンジ単体案件" />
        </Tabs>
      </Box>

      <div className="card-grid">
        {filteredPlans.map((plan) => (
          <Card key={plan.id}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Typography variant="h6" component="h2" gutterBottom>
                  {plan.title}
                </Typography>
                <Tooltip title={plan.is_technical_only ? "技術のみのプロジェクト" : "ビジネス関連プロジェクト"}>
                  <Chip
                    icon={plan.is_technical_only ? <CodeIcon /> : <DescriptionIcon />}
                    label={plan.is_technical_only ? "テック" : "ビジネス"}
                    color={plan.is_technical_only ? "secondary" : "primary"}
                    size="small"
                  />
                </Tooltip>
              </Box>
              <Typography variant="body2" color="text.secondary" paragraph>
                {plan.description.length > 150
                  ? `${plan.description.substring(0, 150)}...`
                  : plan.description}
              </Typography>
              {plan.business_plan_id && plan.business_plan && (
                <Typography variant="caption" color="text.secondary" display="block">
                  ベース: {plan.business_plan.title}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary" display="block">
                作成者: {plan.creator?.full_name || '不明'}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                提出日: {new Date(plan.created_at).toLocaleDateString()}
              </Typography>
              <Box mt={1} display="flex" alignItems="center">
                <GroupIcon fontSize="small" color="action" sx={{ mr: 1 }} />
                <Typography variant="caption" color="text.secondary">
                  チーム ({plan.team_members.length}):
                </Typography>
                <AvatarGroup max={3} sx={{ ml: 1 }}>
                  {plan.team_members.map((member) => (
                    <Tooltip key={member.id} title={`${member.user.full_name} (${member.role})`}>
                      <Avatar sx={{ width: 24, height: 24 }}>
                        {member.user.full_name.charAt(0)}
                      </Avatar>
                    </Tooltip>
                  ))}
                </AvatarGroup>
              </Box>
            </CardContent>
            <CardActions>
              <Button size="small" onClick={() => router.push(`/poc-plans/${plan.id}`)}>
                詳細を見る
              </Button>
              <Button
                size="small"
                variant={plan.has_voted ? 'outlined' : 'contained'}
                startIcon={<ThumbUpIcon />}
                onClick={() => handleVote(plan.id)}
              >
                {plan.has_voted ? '取消し' : '投票'} ({plan.vote_count || 0})
              </Button>
              <Button
                size="small"
                startIcon={<GroupIcon />}
                onClick={() => handleJoinTeam(plan.id)}
              >
                チームに参加
              </Button>
            </CardActions>
          </Card>
        ))}
      </div>

      {filteredPlans.length === 0 && (
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            PoCプランが見つかりません
          </Typography>
        </Box>
      )}
    </div>
  );
}
