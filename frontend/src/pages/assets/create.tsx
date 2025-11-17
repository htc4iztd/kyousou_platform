import React, { useState } from "react";
import { useRouter } from "next/router";
import {
  Typography,
  Box,
  Button,
  Paper,
  TextField,
  Grid,
  Alert,
} from "@mui/material";

const initialForm = {
  group_id: "",
  name: "",
  description: "",
  department: "",
  use_case: "",
  contact_name: "",
  contact_employee_number: "",
  contact_email: "",
  document_url: "",
};

export default function AssetCreatePage() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess(false);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/assets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...form,
          group_id: form.group_id ? Number(form.group_id) : null,
        }),
      });
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => {
          router.push("/assets");
        }, 1000);
      } else {
        const data = await res.json();
        setError(data.detail || "登録に失敗しました");
      }
    } catch (e) {
      setError("登録に失敗しました");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box maxWidth={700} mx="auto">
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          社内アセットの新規登録
        </Typography>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                label="アセットグループID"
                name="group_id"
                value={form.group_id}
                onChange={handleChange}
                fullWidth
                type="number"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="アセット名称"
                name="name"
                value={form.name}
                onChange={handleChange}
                fullWidth
                required
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="アセット内容"
                name="description"
                value={form.description}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={2}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="アセット主幹部門"
                name="department"
                value={form.department}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                label="具体的なユースケース例"
                name="use_case"
                value={form.use_case}
                onChange={handleChange}
                fullWidth
                multiline
                minRows={2}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="窓口担当者名"
                name="contact_name"
                value={form.contact_name}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="窓口担当者社員番号"
                name="contact_employee_number"
                value={form.contact_employee_number}
                onChange={handleChange}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                label="窓口担当者メールアドレス"
                name="contact_email"
                value={form.contact_email}
                onChange={handleChange}
                fullWidth
                type="email"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="関連資料リンク"
                name="document_url"
                value={form.document_url}
                onChange={handleChange}
                fullWidth
                type="url"
              />
            </Grid>
          </Grid>
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mt: 2 }}>
              登録が完了しました。自動的に一覧へ移動します。
            </Alert>
          )}
          <Box mt={3} display="flex" justifyContent="flex-end">
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading}
            >
              登録
            </Button>
          </Box>
        </form>
      </Paper>
    </Box>
  );
}
