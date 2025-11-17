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
} from '@mui/material';
import { Save as SaveIcon } from '@mui/icons-material';

interface BusinessReformProposalFormData {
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

export default function EditBusinessReformProposal() {
  const router = useRouter();
  const { id } = router.query;
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState<BusinessReformProposalFormData>({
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
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    setIsAuthenticated(true);

    if (id) {
      fetchProposal();
    }
  }, [router, id]);

  const fetchProposal = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/business-reform-proposals/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const proposalData = await response.json();
      setFormData({
        title: proposalData.title || '',
        description: proposalData.description || '',
        current_situation: proposalData.current_situation || '',
        problem_analysis: proposalData.problem_analysis || '',
        proposed_solution: proposalData.proposed_solution || '',
        expected_benefits: proposalData.expected_benefits || '',
        implementation_approach: proposalData.implementation_approach || '',
        required_resources: proposalData.required_resources || '',
        timeline: proposalData.timeline || '',
        risk_assessment: proposalData.risk_assessment || '',
        success_metrics: proposalData.success_metrics || '',
      });
    } catch (err) {
      console.error(err);
      setError('業務改革案の取得に失敗しました');
    } finally {
      setLoading(false);
    }
  };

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
      const response = await fetch(`/api/business-reform-proposals/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to update business reform proposal');
      }

      setSuccess(true);
      setTimeout(() => {
        router.push(`/business-reform-proposals/${id}`);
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

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <div>
      <Typography variant="h4" component="h1" gutterBottom className="page-title">
        業務改革案の編集
      </Typography>

      <Paper elevation={3} sx={{ p: 4, mb: 4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                label="タイトル"
                name="title"
                value={formData.title}
                onChange={handleChange}
                variant="outlined"
                helperText="業務改革案の簡潔で分かりやすいタイトル"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                multiline
                rows={8}
                label="詳細説明"
                name="description"
                value={formData.description}
                onChange={handleChange}
                variant="outlined"
                helperText="業務改革案の詳細な説明、現状の課題、提案する解決策、期待される効果などを記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="現状"
                name="current_situation"
                value={formData.current_situation}
                onChange={handleChange}
                variant="outlined"
                helperText="現在の業務状況を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="課題分析"
                name="problem_analysis"
                value={formData.problem_analysis}
                onChange={handleChange}
                variant="outlined"
                helperText="現状の課題や原因分析を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="提案する解決策"
                name="proposed_solution"
                value={formData.proposed_solution}
                onChange={handleChange}
                variant="outlined"
                helperText="提案する具体的な解決策を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="期待される効果"
                name="expected_benefits"
                value={formData.expected_benefits}
                onChange={handleChange}
                variant="outlined"
                helperText="期待される成果やメリットを記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={4}
                label="実施アプローチ"
                name="implementation_approach"
                value={formData.implementation_approach}
                onChange={handleChange}
                variant="outlined"
                helperText="実施方法や進め方を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="必要なリソース"
                name="required_resources"
                value={formData.required_resources}
                onChange={handleChange}
                variant="outlined"
                helperText="必要な人員・スキル・ツールなどを記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={2}
                label="タイムライン"
                name="timeline"
                value={formData.timeline}
                onChange={handleChange}
                variant="outlined"
                helperText="実施スケジュールの概要を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="リスク評価"
                name="risk_assessment"
                value={formData.risk_assessment}
                onChange={handleChange}
                variant="outlined"
                helperText="想定されるリスクと対策を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                multiline
                rows={3}
                label="成功指標"
                name="success_metrics"
                value={formData.success_metrics}
                onChange={handleChange}
                variant="outlined"
                helperText="成功を測るための指標を記載してください"
              />
            </Grid>

            <Grid item xs={12}>
              <Box display="flex" justifyContent="flex-end">
                <Button
                  type="button"
                  variant="outlined"
                  color="secondary"
                  sx={{ mr: 2 }}
                  onClick={() => router.push(`/business-reform-proposals/${id}`)}
                  disabled={isSubmitting}
                >
                  キャンセル
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  startIcon={isSubmitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? '保存中...' : '変更を保存'}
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
          業務改革案が正常に更新されました！リダイレクト中...
        </Alert>
      </Snackbar>
    </div>
  );
}
