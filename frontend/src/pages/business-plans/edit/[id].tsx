import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../../components/Layout';
import {
  Container,
  Typography,
  TextField,
  Button,
  Box,
  Paper,
  Alert,
  CircularProgress
} from '@mui/material';

interface BusinessPlan {
  id: number;
  title: string;
  description: string;
  problem_statement: string;
  solution: string;
  target_market: string;
  business_model: string;
  competition: string;
  implementation_plan: string;
  creator_id: number;
  creator_name: string;
}

export default function EditBusinessPlan() {
  const router = useRouter();
  const { id } = router.query;
  const [plan, setPlan] = useState<BusinessPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    problem_statement: '',
    solution: '',
    target_market: '',
    business_model: '',
    competition: '',
    implementation_plan: ''
  });

  useEffect(() => {
    if (id) {
      fetchPlan();
    }
  }, [id]);

  const fetchPlan = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/business-plans/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPlan(data);
        setFormData({
          title: data.title || '',
          description: data.description || '',
          problem_statement: data.problem_statement || '',
          solution: data.solution || '',
          target_market: data.target_market || '',
          business_model: data.business_model || '',
          competition: data.competition || '',
          implementation_plan: data.implementation_plan || ''
        });
      } else if (response.status === 404) {
        setError('ビジネスプランが見つかりません');
      } else if (response.status === 403) {
        setError('このビジネスプランを編集する権限がありません');
      } else {
        setError('ビジネスプランの取得に失敗しました');
      }
    } catch (error) {
      setError('ネットワークエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/business-plans/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setSuccess('ビジネスプランが正常に更新されました');
        setTimeout(() => {
          router.push(`/business-plans/${id}`);
        }, 2000);
      } else if (response.status === 403) {
        setError('このビジネスプランを編集する権限がありません');
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'ビジネスプランの更新に失敗しました');
      }
    } catch (error) {
      setError('ネットワークエラーが発生しました');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return (
      <Layout>
        <Container maxWidth="md" sx={{ mt: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Container>
      </Layout>
    );
  }

  if (error && !plan) {
    return (
      <Layout>
        <Container maxWidth="md" sx={{ mt: 4 }}>
          <Alert severity="error">{error}</Alert>
          <Box sx={{ mt: 2 }}>
            <Button variant="contained" onClick={() => router.push('/business-plans')}>
              ビジネスプラン一覧に戻る
            </Button>
          </Box>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          ビジネスプラン編集
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Paper elevation={3} sx={{ p: 3 }}>
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="タイトル"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              margin="normal"
              required
              disabled={saving}
            />

            <TextField
              fullWidth
              label="説明"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
              helperText="あなたの企画案を通して達成したいことを記入しましょう"
            />

            <TextField
              fullWidth
              label="課題設定"
              value={formData.problem_statement}
              onChange={(e) => handleChange('problem_statement', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
              helperText="あなたの企画案が解決するビジネス課題を記入しましょう"
            />

            <TextField
              fullWidth
              label="解決策"
              value={formData.solution}
              onChange={(e) => handleChange('solution', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
              helperText="ビジネス課題に対してあなたが考える解決手法を記入しましょう"
            />

            <TextField
              fullWidth
              label="ターゲット市場"
              value={formData.target_market}
              onChange={(e) => handleChange('target_market', e.target.value)}
              margin="normal"
              multiline
              rows={3}
              required
              disabled={saving}
              helperText="あなたの企画案の対象となるターゲット顧客や市場について記入しましょう"
            />

            <TextField
              fullWidth
              label="ビジネスモデル"
              value={formData.business_model}
              onChange={(e) => handleChange('business_model', e.target.value)}
              margin="normal"
              multiline
              rows={3}
              required
              disabled={saving}
              helperText="あなたの企画案が実現する収益のモデルを説明しましょう"
            />

            <TextField
              fullWidth
              label="競合分析"
              value={formData.competition}
              onChange={(e) => handleChange('competition', e.target.value)}
              margin="normal"
              multiline
              rows={3}
              required
              disabled={saving}
              helperText="想定される競合ビジネスと、それに対するあなたの企画案の優位性を説明しましょう"
            />

            <TextField
              fullWidth
              label="実装計画"
              value={formData.implementation_plan}
              onChange={(e) => handleChange('implementation_plan', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
              helperText="あなたの企画案を技術的に実装するための手法を（今わかっている範囲でよいので）記入しましょう"
            />

            <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={20} /> : null}
              >
                {saving ? '更新中...' : '更新'}
              </Button>
              <Button
                variant="outlined"
                onClick={() => router.push(`/business-plans/${id}`)}
                disabled={saving}
              >
                キャンセル
              </Button>
            </Box>
          </form>
        </Paper>
      </Container>
    </Layout>
  );
}
