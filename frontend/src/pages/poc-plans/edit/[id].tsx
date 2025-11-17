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
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Checkbox
} from '@mui/material';

interface PoCPlan {
  id: number;
  title: string;
  description: string;
  technical_requirements: string;
  implementation_details: string;
  timeline: string;
  resources_needed: string;
  expected_outcomes: string;
  is_technical_only: boolean;
  business_plan_id?: number;
  creator_id: number;
  creator_name: string;
}

interface BusinessPlan {
  id: number;
  title: string;
}

export default function EditPoCPlan() {
  const router = useRouter();
  const { id } = router.query;
  const [plan, setPlan] = useState<PoCPlan | null>(null);
  const [businessPlans, setBusinessPlans] = useState<BusinessPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    technical_requirements: '',
    implementation_details: '',
    resources_needed: '',
    expected_outcomes: '',
    timeline: '',
    is_technical_only: false,
    business_plan_id: ''
  });

  useEffect(() => {
    if (id) {
      fetchPlan();
      fetchBusinessPlans();
    }
  }, [id]);

  const fetchPlan = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/poc-plans/${id}`, {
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
          technical_requirements: data.technical_requirements || '',
          implementation_details: data.implementation_details || '',
          resources_needed: data.resources_needed || '',
          expected_outcomes: data.expected_outcomes || '',
          timeline: data.timeline || '',
          is_technical_only: data.is_technical_only ?? false,
          business_plan_id: data.business_plan_id?.toString() || ''
        });
      } else if (response.status === 404) {
        setError('PoCプランが見つかりません');
      } else if (response.status === 403) {
        setError('このPoCプランを編集する権限がありません');
      } else {
        setError('PoCプランの取得に失敗しました');
      }
    } catch (error) {
      setError('ネットワークエラーが発生しました');
    } finally {
      setLoading(false);
    }
  };

  const fetchBusinessPlans = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/business-plans/selected/list', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setBusinessPlans(data);
      }
    } catch (error) {
      console.error('Failed to fetch business plans:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('token');
      const submitData = {
        ...formData,
        business_plan_id: formData.business_plan_id ? parseInt(formData.business_plan_id) : null
      };

      const response = await fetch(`/api/poc-plans/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(submitData)
      });

      if (response.ok) {
        setSuccess('PoCプランが正常に更新されました');
        setTimeout(() => {
          router.push(`/poc-plans/${id}`);
        }, 2000);
      } else if (response.status === 403) {
        setError('このPoCプランを編集する権限がありません');
      } else {
        const errorData = await response.json();
        setError(errorData.detail || 'PoCプランの更新に失敗しました');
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
            <Button variant="contained" onClick={() => router.push('/poc-plans')}>
              PoCプラン一覧に戻る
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
          PoCプラン編集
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
            />

            <TextField
              fullWidth
              label="技術的要件"
              value={formData.technical_requirements}
              onChange={(e) => handleChange('technical_requirements', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
            />

            <TextField
              fullWidth
              label="実装詳細"
              value={formData.implementation_details}
              onChange={(e) => handleChange('implementation_details', e.target.value)}
              margin="normal"
              multiline
              rows={4}
              required
              disabled={saving}
            />

            <TextField
              fullWidth
              label="必要なリソース"
              value={formData.resources_needed}
              onChange={(e) => handleChange('resources_needed', e.target.value)}
              margin="normal"
              multiline
              rows={3}
              required
              disabled={saving}
            />

            <TextField
              fullWidth
              label="期待される成果"
              value={formData.expected_outcomes}
              onChange={(e) => handleChange('expected_outcomes', e.target.value)}
              margin="normal"
              multiline
              rows={3}
              required
              disabled={saving}
            />

            <TextField
              fullWidth
              label="タイムライン"
              value={formData.timeline}
              onChange={(e) => handleChange('timeline', e.target.value)}
              margin="normal"
              multiline
              rows={2}
              required
              disabled={saving}
            />

            <FormControl fullWidth margin="normal">
              <InputLabel>関連ビジネスプラン（任意）</InputLabel>
              <Select
                value={formData.business_plan_id}
                onChange={(e) => handleChange('business_plan_id', e.target.value)}
                disabled={saving}
              >
                <MenuItem value="">なし</MenuItem>
                {businessPlans.map((bp) => (
                  <MenuItem key={bp.id} value={bp.id.toString()}>
                    {bp.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.is_technical_only}
                  onChange={(e) => handleChange('is_technical_only', e.target.checked)}
                  disabled={saving}
                />
              }
              label="技術検証のみ（ビジネス要素なし）"
              sx={{ mt: 2, mb: 2 }}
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
                onClick={() => router.push(`/poc-plans/${id}`)}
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
