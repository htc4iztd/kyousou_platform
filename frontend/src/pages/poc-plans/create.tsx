import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  Typography,
  Box,
  TextField,
  Button,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Snackbar,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormHelperText,
  Checkbox,
  FormControlLabel,
  Divider,
} from '@mui/material';
import { Send as SendIcon } from '@mui/icons-material';

interface Plan {
  id: number;
  title: string;
  plan_type?: 'business_plan' | 'business_reform_proposal';
  is_selected?: boolean;
}

interface PoCPlanFormData {
  title: string;
  description: string;
  technical_requirements: string;
  implementation_details: string;
  timeline: string;
  resources_needed: string;
  expected_outcomes: string;
  business_plan_id: number | null;
  business_reform_proposal_id: number | null;
  is_technical_only: boolean;
}

export default function CreatePoCPlan() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [businessPlans, setBusinessPlans] = useState<Plan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [selectedParent, setSelectedParent] = useState<string>('');
  const [formData, setFormData] = useState<PoCPlanFormData>({
    title: '',
    description: '',
    technical_requirements: '',
    implementation_details: '',
    timeline: '',
    resources_needed: '',
    expected_outcomes: '',
    business_plan_id: null,
    business_reform_proposal_id: null,
    is_technical_only: false,
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
    } else {
      setIsAuthenticated(true);
      fetchBusinessPlans();
    }
  }, [router]);

  const fetchBusinessPlans = async () => {
    setLoadingPlans(true);
    try {
      const token = localStorage.getItem('token');
      
      // 事業計画と業務改革案を並行取得
      const [businessPlansRes, businessReformProposalsRes] = await Promise.all([
        fetch('/api/business-plans', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/business-reform-proposals', {
          headers: { Authorization: `Bearer ${token}` },
        })
      ]);

      let allPlans: Plan[] = [];

      // 事業計画データの取得（全件）。未選定のものは選択不可としてUIで無効化表示
      if (businessPlansRes.ok) {
        const businessPlansData = await businessPlansRes.json();
        const businessPlansWithType = businessPlansData.map((plan: any) => ({
          ...plan,
          plan_type: 'business_plan' as const
        }));
        allPlans = [...allPlans, ...businessPlansWithType];
      }

      // 業務改革案データの取得（すべて）
      if (businessReformProposalsRes.ok) {
        const businessReformProposalsData = await businessReformProposalsRes.json();
        const businessReformProposalsWithType = businessReformProposalsData.map((proposal: any) => ({
          ...proposal,
          plan_type: 'business_reform_proposal' as const
        }));
        allPlans = [...allPlans, ...businessReformProposalsWithType];
      }

      setBusinessPlans(allPlans);
    } catch (err) {
      console.error('Error fetching plans:', err);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSelectChange = (e: any) => {
    const { value } = e.target as { value: string };
    setSelectedParent(value);

    if (!value) {
      // クリア
      setFormData((prev) => ({
        ...prev,
        business_plan_id: null,
        business_reform_proposal_id: null,
      }));
      return;
    }

    if (value.startsWith('bp:')) {
      const id = parseInt(value.split(':')[1], 10);
      setFormData((prev) => ({
        ...prev,
        business_plan_id: id,
        business_reform_proposal_id: null,
      }));
    } else if (value.startsWith('brp:')) {
      const id = parseInt(value.split(':')[1], 10);
      setFormData((prev) => ({
        ...prev,
        business_plan_id: null,
        business_reform_proposal_id: id,
      }));
    }
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: checked,
      // 技術検証のみの場合は親プラン選択を完全クリア
      ...(name === 'is_technical_only' && checked
        ? { business_plan_id: null, business_reform_proposal_id: null }
        : {}),
    }));
    if (name === 'is_technical_only' && checked) {
      setSelectedParent('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/poc-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to submit PoC plan');
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/poc-plans');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : '不明なエラーが発生しました');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return null; // Will redirect to login
  }

  return (
    <div>
      <Typography variant="h4" component="h1" gutterBottom className="page-title">
        新しいPoCプランの提出
      </Typography>

      <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={formData.is_technical_only}
                      onChange={handleCheckboxChange}
                      name="is_technical_only"
                      color="primary"
                    />
                  }
                  label="事業計画案・業務改革案を引き継がないで実験プロジェクトとして実施する"
                />
            </Grid>

            {!formData.is_technical_only && (
              <Grid item xs={12}>
                <FormControl fullWidth required>
                  <InputLabel id="business-plan-label">事業計画・業務改革案を引き継ぐ</InputLabel>
                  <Select
                    labelId="business-plan-label"
                    id="parent_selector"
                    name="parent_selector"
                    value={selectedParent}
                    onChange={handleSelectChange}
                    label="事業計画・業務改革案を引き継ぐ"
                    disabled={formData.is_technical_only || loadingPlans}
                  >
                    <MenuItem value="">
                      <em>プランを選択してください</em>
                    </MenuItem>
                    {businessPlans.map((plan) => {
                      const value = plan.plan_type === 'business_plan' ? `bp:${plan.id}` : `brp:${plan.id}`;
                      const notSelected = plan.plan_type === 'business_plan' && plan.is_selected !== true;
                      return (
                        <MenuItem key={plan.id} value={value}>
                          {plan.title} ({plan.plan_type === 'business_plan' ? '事業計画' : '業務改革案'})
                        </MenuItem>
                      );
                    })}
                  </Select>
                  <FormHelperText>
                    {loadingPlans ? 'プランを読み込み中...' : 'このPoCに関連する事業計画または業務改革案を選択してください'}
                  </FormHelperText>
                </FormControl>
              </Grid>
            )}

            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="タイトル"
                name="title"
                value={formData.title}
                onChange={handleChange}
                variant="outlined"
                helperText="PoCプランの簡潔で分かりやすいタイトル"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={4}
                label="説明"
                name="description"
                value={formData.description}
                onChange={handleChange}
                variant="outlined"
                helperText="PoCプロジェクトの詳細な説明"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={3}
                label="技術要件"
                name="technical_requirements"
                value={formData.technical_requirements}
                onChange={handleChange}
                variant="outlined"
                helperText="このPoCに必要な技術スキル、ツール、テクノロジーをリストアップ"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={4}
                label="実装アプローチ"
                name="implementation_details"
                value={formData.implementation_details}
                onChange={handleChange}
                variant="outlined"
                helperText="このPoCを実装するためのアプローチを説明"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={3}
                label="タイムライン"
                name="timeline"
                value={formData.timeline}
                onChange={handleChange}
                variant="outlined"
                helperText="このPoCを完了するためのタイムラインを概説"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={3}
                label="必要なリソース"
                name="resources_needed"
                value={formData.resources_needed}
                onChange={handleChange}
                variant="outlined"
                helperText="このPoCに必要なリソースを説明（例：チームメンバー、ハードウェア、ソフトウェア）"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={3}
                label="期待される成果"
                name="expected_outcomes"
                value={formData.expected_outcomes}
                onChange={handleChange}
                variant="outlined"
                helperText="このPoCの期待される成果と成功基準を説明"
              />
            </Grid>

            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end">
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  sx={{ mr: 2 }}
                  onClick={() => router.push('/poc-plans')}
                  disabled={isSubmitting}
                >
                  キャンセル
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <SendIcon />}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? '提出中...' : 'PoCプランを提出'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Paper>

      <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError(null)}>
        <Alert onClose={() => setError(null)} severity="error" sx={{ width: '100%' }}>
          {error}
        </Alert>
      </Snackbar>

      <Snackbar open={success} autoHideDuration={6000} onClose={() => setSuccess(false)}>
        <Alert onClose={() => setSuccess(false)} severity="success" sx={{ width: '100%' }}>
          PoCプランが正常に提出されました！リダイレクト中...
        </Alert>
      </Snackbar>
    </div>
  );
}
