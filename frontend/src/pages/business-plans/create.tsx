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
} from '@mui/material';
import { Send as SendIcon } from '@mui/icons-material';

interface BusinessPlanFormData {
  plan_type: string;
  title: string;
  description: string;
  problem_statement: string;
  solution: string;
  target_market: string;
  business_model: string;
  competition: string;
  implementation_plan: string;
}

interface BusinessReformProposalFormData {
  plan_type: string;
  title: string;
  description: string;
  current_situation: string;
  problem_analysis: string;
  proposed_solution: string;
  expected_benefits: string;
  implementation_approach: string;
  required_resources: string;
  timeline: string;
  risk_assessment: string;
  success_metrics: string;
}

type FormData = BusinessPlanFormData | BusinessReformProposalFormData;

export default function CreateBusinessPlan() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    plan_type: 'business_plan',
    title: '',
    description: '',
    problem_statement: '',
    solution: '',
    target_market: '',
    business_model: '',
    competition: '',
    implementation_plan: '',
  });

  const initializeFormData = (planType: string): FormData => {
    if (planType === 'business_reform_proposal') {
      return {
        plan_type: 'business_reform_proposal',
        title: '',
        description: '',
        current_situation: '',
        problem_analysis: '',
        proposed_solution: '',
        expected_benefits: '',
        implementation_approach: '',
        required_resources: '',
        timeline: '',
        risk_assessment: '',
        success_metrics: '',
      };
    } else {
      return {
        plan_type: 'business_plan',
        title: '',
        description: '',
        problem_statement: '',
        solution: '',
        target_market: '',
        business_model: '',
        competition: '',
        implementation_plan: '',
      };
    }
  };

  const handlePlanTypeChange = (planType: string) => {
    const newFormData = initializeFormData(planType);
    // Keep title and description if they exist
    newFormData.title = formData.title;
    newFormData.description = formData.description;
    setFormData(newFormData);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const apiEndpoint = formData.plan_type === 'business_reform_proposal' 
        ? '/api/business-reform-proposals/' 
        : '/api/business-plans/';
      
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        const errorMessage = formData.plan_type === 'business_reform_proposal'
          ? '業務改革案の提出に失敗しました'
          : 'ビジネスプランの提出に失敗しました';
        throw new Error(errorData.detail || errorMessage);
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/business-plans');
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
        {formData.plan_type === 'business_reform_proposal' ? '業務改革案の提出' : 'ビジネスプランの提出'}
      </Typography>

      <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>プランタイプ</InputLabel>
                <Select
                  name="plan_type"
                  value={formData.plan_type}
                  onChange={(e) => handlePlanTypeChange(e.target.value)}
                  label="プランタイプ"
                >
                  <MenuItem value="business_plan">事業計画</MenuItem>
                  <MenuItem value="business_reform_proposal">業務改革案</MenuItem>
                </Select>
              </FormControl>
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
                helperText={formData.plan_type === 'business_reform_proposal' ? '業務改革案のタイトルを記入しましょう' : 'ビジネスプランのタイトルを記入しましょう'}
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
                helperText={formData.plan_type === 'business_reform_proposal' ? '業務改革案を通して達成したいことを記入しましょう' : 'あなたの企画案を通して達成したいことを記入しましょう'}
              />
            </Grid>

            {formData.plan_type === 'business_plan' ? (
              <>
                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="課題設定"
                    name="problem_statement"
                    value={(formData as BusinessPlanFormData).problem_statement}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="あなたの企画案が解決するビジネス課題を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="解決策"
                    name="solution"
                    value={(formData as BusinessPlanFormData).solution}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="ビジネス課題に対してあなたが考える解決手法を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="ターゲット市場"
                    name="target_market"
                    value={(formData as BusinessPlanFormData).target_market}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="あなたの企画案の対象となるターゲット顧客や市場について記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="ビジネスモデル"
                    name="business_model"
                    value={(formData as BusinessPlanFormData).business_model}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="あなたの企画案が実現する収益のモデルを説明しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="競合分析"
                    name="competition"
                    value={(formData as BusinessPlanFormData).competition}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="想定される競合ビジネスと、それに対するあなたの企画案の優位性を説明しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="実装計画"
                    name="implementation_plan"
                    value={(formData as BusinessPlanFormData).implementation_plan}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="あなたの企画案を技術的に実装するための手法を（今わかっている範囲でよいので）記入しましょう"
                  />
                </Grid>
              </>
            ) : (
              <>
                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="現状"
                    name="current_situation"
                    value={(formData as BusinessReformProposalFormData).current_situation}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="現在の業務状況や課題の背景を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="問題分析"
                    name="problem_analysis"
                    value={(formData as BusinessReformProposalFormData).problem_analysis}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="現状の問題点を詳細に分析して記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="提案する解決策"
                    name="proposed_solution"
                    value={(formData as BusinessReformProposalFormData).proposed_solution}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="問題解決のための具体的な改革案を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="期待される効果"
                    name="expected_benefits"
                    value={(formData as BusinessReformProposalFormData).expected_benefits}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案実施により期待される効果や利益を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={4}
                    label="実装アプローチ"
                    name="implementation_approach"
                    value={(formData as BusinessReformProposalFormData).implementation_approach}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案を実装するための具体的なアプローチを記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="必要なリソース"
                    name="required_resources"
                    value={(formData as BusinessReformProposalFormData).required_resources}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案実施に必要な人員、予算、システムなどのリソースを記入しましょう"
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
                    value={(formData as BusinessReformProposalFormData).timeline}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案実施のスケジュールや段階的な計画を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="リスク評価"
                    name="risk_assessment"
                    value={(formData as BusinessReformProposalFormData).risk_assessment}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案実施に伴うリスクとその対策を記入しましょう"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    required
                    fullWidth
                    multiline
                    rows={3}
                    label="成功指標"
                    name="success_metrics"
                    value={(formData as BusinessReformProposalFormData).success_metrics}
                    onChange={handleChange}
                    variant="outlined"
                    helperText="改革案の成功を測定するための具体的な指標を記入しましょう"
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end">
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  sx={{ mr: 2 }}
                  onClick={() => router.push('/business-plans')}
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
                  {isSubmitting ? '送信中...' : (formData.plan_type === 'business_reform_proposal' ? '業務改革案を提出' : 'ビジネスプランを提出')}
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
          {formData.plan_type === 'business_reform_proposal' ? '業務改革案が正常に提出されました！リダイレクト中...' : 'ビジネスプランが正常に提出されました！リダイレクト中...'}
        </Alert>
      </Snackbar>
    </div>
  );
}
