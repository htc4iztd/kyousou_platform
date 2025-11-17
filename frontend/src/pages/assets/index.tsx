import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Typography,
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
} from "@mui/material";

// Asset 型を定義
interface Asset {
  id: number;
  group_id: number;
  name: string;
  description: string;
  department: string;
  use_case: string;
  contact_name: string;
  contact_employee_number: string;
  contact_email: string;
  document_url?: string;
}

const columns = [
  { id: "id", label: "アセットID" },
  { id: "group_id", label: "アセットグループID" },
  { id: "name", label: "アセット名称" },
  { id: "description", label: "アセット内容" },
  { id: "department", label: "アセット主幹部門" },
  { id: "use_case", label: "具体的なユースケース例" },
  { id: "contact_name", label: "窓口担当者名" },
  { id: "contact_employee_number", label: "窓口担当者社員番号" },
  { id: "contact_email", label: "窓口担当者メールアドレス" },
  { id: "document_url", label: "関連資料リンク" },
];

export default function AssetListPage() {
  // useState に Asset[] 型を明示
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/assets", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data: Asset[] = await res.json();
          setAssets(data);
        }
      } catch (e) {
        console.error("Error fetching assets:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchAssets();
  }, []);

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          社内アセット一覧
        </Typography>
        <Link href="/assets/create" passHref legacyBehavior>
          <Button variant="contained" color="primary" component="a">
            社内アセットの新規登録
          </Button>
        </Link>
      </Box>
      <Paper>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  {columns.map((col) => (
                    <TableCell key={col.id}>{col.label}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {assets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} align="center">
                      登録されたアセットがありません
                    </TableCell>
                  </TableRow>
                ) : (
                  assets.map((asset) => (
                    <TableRow key={asset.id}>
                      <TableCell>{asset.id}</TableCell>
                      <TableCell>{asset.group_id}</TableCell>
                      <TableCell>{asset.name}</TableCell>
                      <TableCell>{asset.description}</TableCell>
                      <TableCell>{asset.department}</TableCell>
                      <TableCell>{asset.use_case}</TableCell>
                      <TableCell>{asset.contact_name}</TableCell>
                      <TableCell>{asset.contact_employee_number}</TableCell>
                      <TableCell>{asset.contact_email}</TableCell>
                      <TableCell>
                        {asset.document_url ? (
                          <a href={asset.document_url} target="_blank" rel="noopener noreferrer">
                            資料リンク
                          </a>
                        ) : (
                          ""
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  );
}