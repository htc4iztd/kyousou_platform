// src/pages/business-plans/index.tsx
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Typography,
  Button,
  Box,
  Card,
  CardContent,
  CardActions,
  TextField,
  InputAdornment,
  Tabs,
  Tab,
  Chip,
  Tooltip,
  CircularProgress,
  Alert,
  Avatar,
  AvatarGroup,
} from '@mui/material';
import {
  Search as SearchIcon,
  ThumbUp as ThumbUpIcon,
  Add as AddIcon,
  Group as GroupIcon,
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

// 共通の基底インターフェース
interface BasePlan {
  id: number;
  title: string;
  description: string;
  creator_name: string;
  creator_id: number;
  vote_count: number;
  is_selected: boolean;
  created_at: string;
  has_voted?: boolean;
  team_members?: TeamMember[];
  plan_type: 'business_plan' | 'business_reform_proposal';
}

// 事業計画用（既存を拡張）
interface BusinessPlan extends BasePlan {
  plan_type: 'business_plan';
}

// 業務改革案用（新規）
interface BusinessReformProposal extends BasePlan {
  plan_type: 'business_reform_proposal';
}

// 統合型
type UnifiedPlan = BusinessPlan | BusinessReformProposal;

export default function BusinessPlans() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [allPlans, setAllPlans] = useState<UnifiedPlan[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 認証チェック＆データ取得
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    setIsAuthenticated(true);

    (async () => {
      setLoading(true);
      setError(null);
      try {
        console.log('[BusinessPlans] token:', token);
        
        // 事業計画と業務改革案を並行取得
        const [businessPlansRes, businessReformProposalsRes] = await Promise.all([
          fetch('/api/business-plans', {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch('/api/business-reform-proposals', {
            headers: { Authorization: `Bearer ${token}` },
          })
        ]);

        // トークン期限切れ等で 401 が返ってきた場合
        if (businessPlansRes.status === 401 || businessReformProposalsRes.status === 401) {
          localStorage.removeItem('token');
          router.push('/login');
          return;
        }

        // 事業計画データの取得
        let businessPlansData: BusinessPlan[] = [];
        if (businessPlansRes.ok) {
          const rawBusinessPlans = await businessPlansRes.json();
          businessPlansData = rawBusinessPlans.map((plan: any) => ({
            ...plan,
            plan_type: 'business_plan' as const
          }));
        }

        // 業務改革案データの取得
        let businessReformProposalsData: BusinessReformProposal[] = [];
        if (businessReformProposalsRes.ok) {
          const rawBusinessReformProposals = await businessReformProposalsRes.json();
          businessReformProposalsData = rawBusinessReformProposals.map((proposal: any) => ({
            ...proposal,
            plan_type: 'business_reform_proposal' as const
          }));
        }

        // 統合データの作成
        const allPlansData: UnifiedPlan[] = [...businessPlansData, ...businessReformProposalsData];
        
        // 各プランの投票済み状態とチーム情報を取得
        const plansWithVoteStatus = await Promise.all(
          allPlansData.map(async (plan) => {
            try {
              const apiPrefix = plan.plan_type === 'business_plan' ? 'business-plans' : 'business-reform-proposals';
              const [voteRes, teamRes] = await Promise.all([
                fetch(`/api/${apiPrefix}/${plan.id}/user-vote`, {
                  headers: { Authorization: `Bearer ${token}` },
                }),
                fetch(`/api/${apiPrefix}/${plan.id}/team`, {
                  headers: { Authorization: `Bearer ${token}` },
                })
              ]);
              
              const hasVoted = voteRes.ok ? await voteRes.json() : false;
              const teamMembers = teamRes.ok ? await teamRes.json() : [];
              
              return { ...plan, has_voted: hasVoted, team_members: teamMembers };
            } catch (err) {
              console.error(`Failed to get vote status for plan ${plan.id}:`, err);
              return { ...plan, has_voted: false, team_members: [] };
            }
          })
        );
        
        // 作成日時でソート（新しい順）
        plansWithVoteStatus.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        
        setAllPlans(plansWithVoteStatus);
      } catch (err) {
        console.error(err);
        setError('プランの取得に失敗しました');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setSearchTerm(e.target.value);

  const handleTabChange = (_: React.SyntheticEvent, newValue: number) =>
    setTabValue(newValue);

const handleVote = async (id: number, type: 'business_plan' | 'business_reform_proposal') => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    const plan = allPlans.find((p: UnifiedPlan) => p.id === id && p.plan_type === type);
    if (!plan) return;

    const isVoting = !plan.has_voted;
    const method = isVoting ? 'POST' : 'DELETE';
    const apiPrefix = plan.plan_type === 'business_plan' ? 'business-plans' : 'business-reform-proposals';

    try {
      const res = await fetch(`/api/${apiPrefix}/${id}/vote`, {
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
      setAllPlans((plans: UnifiedPlan[]) =>
        plans.map((p: UnifiedPlan) =>
          p.id === id && p.plan_type === type
            ? {
                ...p,
                vote_count: p.vote_count + (isVoting ? 1 : -1),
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

const handleJoinTeam = async (id: number, type: 'business_plan' | 'business_reform_proposal') => {
    try {
      const token = localStorage.getItem('token');
      const plan = allPlans.find((p: UnifiedPlan) => p.id === id && p.plan_type === type);
      if (!plan) return;

      const apiPrefix = plan.plan_type === 'business_plan' ? 'business-plans' : 'business-reform-proposals';
      const response = await fetch(`/api/${apiPrefix}/${id}/team`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: 'business'
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.detail || 'Failed to join team');
      }

      // チーム参加成功後、データを再取得してUIを更新
      const teamRes = await fetch(`/api/${apiPrefix}/${id}/team`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (teamRes.ok) {
        const teamMembers = await teamRes.json();
        setAllPlans((plans: UnifiedPlan[]) =>
          plans.map((p: UnifiedPlan) =>
            p.id === id && p.plan_type === type ? { ...p, team_members: teamMembers } : p
          )
        );
      }

      alert('チームに参加しました！');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'チーム参加に失敗しました');
    }
  };

  // ローカルフィルタリング
  const filteredPlans = allPlans.filter((plan: UnifiedPlan) => {
    const txt = `${plan.title} ${plan.description}`.toLowerCase();
    const matches = txt.includes(searchTerm.toLowerCase());
    if (tabValue === 1) return matches && plan.is_selected;
    if (tabValue === 2) return matches && !plan.is_selected;
    if (tabValue === 3) return matches && plan.plan_type === 'business_plan';
    if (tabValue === 4) return matches && plan.plan_type === 'business_reform_proposal';
    return matches;
  });

  if (!isAuthenticated) return null;

  return (
    <div>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">ビジネスプラン</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => router.push('/business-plans/create')}
        >
          新規プラン提出
        </Button>
      </Box>

      {loading && (
        <Box textAlign="center" py={4}>
          <CircularProgress />
        </Box>
      )}

      {error && <Alert severity="error">{error}</Alert>}

      {!loading && !error && (
        <>
          <Box mb={3}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="ビジネスプランを検索..."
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
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label="すべてのプラン" />
              <Tab label="選定されたプラン" />
              <Tab label="審査中のプラン" />
              <Tab label="事業計画" />
              <Tab label="業務改革案" />
            </Tabs>
          </Box>

          <div className="card-grid">
            {filteredPlans.map((plan) => (
              <Card key={`${plan.plan_type}:${plan.id}`} sx={{ mb: 2 }}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="h6">{plan.title}</Typography>
                    <Box display="flex" gap={1}>
                      <Chip 
                        label={plan.plan_type === 'business_plan' ? '事業計画' : '業務改革案'} 
                        color={plan.plan_type === 'business_plan' ? 'primary' : 'secondary'} 
                        size="small" 
                      />
                      {plan.is_selected && (
                        <Tooltip title="PoCフェーズに選定されました">
                          <Chip label="選定済" color="success" size="small" />
                        </Tooltip>
                      )}
                    </Box>
                  </Box>
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {plan.description.length > 150
                      ? `${plan.description.slice(0, 150)}…`
                      : plan.description}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    作成者: {plan.creator_name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
                    提出日: {new Date(plan.created_at).toLocaleDateString()}
                  </Typography>
                  {plan.team_members && plan.team_members.length > 0 && (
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
                  )}
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    onClick={() => {
                      const detailPath = plan.plan_type === 'business_plan' 
                        ? `/business-plans/${plan.id}` 
                        : `/business-reform-proposals/${plan.id}`;
                      router.push(detailPath);
                    }}
                  >
                    詳細を見る
                  </Button>
                  <Button
                    size="small"
                    variant={plan.has_voted ? 'outlined' : 'contained'}
                    startIcon={<ThumbUpIcon />}
                    onClick={() => handleVote(plan.id, plan.plan_type)}
                  >
                    {plan.has_voted ? '取消し' : '投票'} ({plan.vote_count})
                  </Button>
                  <Button
                    size="small"
                    startIcon={<GroupIcon />}
                    onClick={() => handleJoinTeam(plan.id, plan.plan_type)}
                  >
                    チームに参加
                  </Button>
                </CardActions>
              </Card>
            ))}

            {filteredPlans.length === 0 && (
              <Box textAlign="center" py={4}>
                <Typography variant="h6" color="text.secondary">
                  ビジネスプランが見つかりません
                </Typography>
              </Box>
            )}
          </div>
        </>
      )}
    </div>
  );
}
