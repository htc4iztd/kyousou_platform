// src/components/Layout.tsx
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Container,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Button,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  Dashboard as DashboardIcon,
  Description as DescriptionIcon,
  Code as CodeIcon,
  AccountCircle as AccountCircleIcon,
  ExitToApp as ExitToAppIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import Link from 'next/link';
import { openNotificationsSocket } from '@/lib/ws';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const router = useRouter();
  const [notificationCount, setNotificationCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState<null | HTMLElement>(null);
  const [currentUser, setCurrentUser] = useState<{ full_name: string; username: string } | null>(null);

  // ユーザー情報と通知件数を取得
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // ユーザー情報を取得
        const userRes = await fetch('/api/users/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (userRes.ok) {
          const userData = await userRes.json();
          setCurrentUser({
            full_name: userData.full_name,
            username: userData.username,
          });
        }

        // 通知件数を取得
        const notificationRes = await fetch('/api/notifications/unread-count', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (notificationRes.ok) {
          const count = await notificationRes.json();
          setNotificationCount(count);
        }
      } catch (err) {
        console.error('Error fetching user data:', err);
      }
    };

    fetchUserData();
  }, []);

  // WebSocket 接続（通知）
  useEffect(() => {
    let ws: WebSocket | null = null;
    const token = localStorage.getItem('token');
    if (token) {
      try {
        ws = openNotificationsSocket(() => token, (msg) => {
          if (msg && msg.type === 'new_notification') {
            setNotificationCount((c) => c + 1);
          }
        });
      } catch (e) {
        console.error('Error initializing WebSocket:', e);
      }
    }

    return () => {
      try {
        if (ws) ws.close();
      } catch {
        // ignore
      }
    };
  }, []);

  const handleProfileMenuOpen = (e: React.MouseEvent<HTMLElement>) => setAnchorEl(e.currentTarget);
  const handleNotificationMenuOpen = (e: React.MouseEvent<HTMLElement>) => setNotificationAnchorEl(e.currentTarget);
  const handleMenuClose = () => {
    setAnchorEl(null);
    setNotificationAnchorEl(null);
  };
  const handleDrawerToggle = () => setDrawerOpen(prev => !prev);
  const handleLogout = async () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  // ログイン・登録ページではレイアウト不要
  if (['/login', '/register'].includes(router.pathname)) {
    return <>{children}</>;
  }

  const drawer = (
    <div>
      <Toolbar>
        <Typography variant="h6">社内共創プラットフォーム</Typography>
      </Toolbar>
      <Divider />
      <List>
        <Link href="/" passHref>
          <ListItem button component="a">
            <ListItemIcon><DashboardIcon /></ListItemIcon>
            <ListItemText primary="Dashboard" />
          </ListItem>
        </Link>
        <Link href="/business-plans" passHref>
          <ListItem button component="a">
            <ListItemIcon><DescriptionIcon /></ListItemIcon>
            <ListItemText primary="Business Plans" />
          </ListItem>
        </Link>
        <Link href="/poc-plans" passHref>
          <ListItem button component="a">
            <ListItemIcon><CodeIcon /></ListItemIcon>
            <ListItemText primary="PoC Plans" />
          </ListItem>
        </Link>
      </List>
      <Divider />
      <List>
        <Link href="/profile" passHref>
          <ListItem button component="a">
            <ListItemIcon><PersonIcon /></ListItemIcon>
            <ListItemText primary="Profile" />
          </ListItem>
        </Link>
      </List>
    </div>
  );

  return (
    <>
      <AppBar position="fixed" sx={{ zIndex: theme => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            社内共創プラットフォーム
          </Typography>
          <IconButton color="inherit" onClick={handleNotificationMenuOpen}>
            <Badge badgeContent={notificationCount} color="error">
              <NotificationsIcon />
            </Badge>
          </IconButton>
          <IconButton edge="end" onClick={handleProfileMenuOpen} color="inherit">
            <AccountCircleIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* プロフィールメニュー */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {currentUser && (
          <MenuItem disabled>
            <Box>
              <Typography variant="subtitle2">{currentUser.full_name}</Typography>
              <Typography variant="caption" color="text.secondary">
                @{currentUser.username}
              </Typography>
            </Box>
          </MenuItem>
        )}
        <Divider />
        <MenuItem onClick={() => router.push('/profile')}>Profile</MenuItem>
        <MenuItem onClick={handleLogout}>
          <ExitToAppIcon fontSize="small" sx={{ mr: 1 }} /> Logout
        </MenuItem>
      </Menu>

      {/* 通知メニュー */}
      <Menu
        anchorEl={notificationAnchorEl}
        open={Boolean(notificationAnchorEl)}
        onClose={handleMenuClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem onClick={() => router.push('/notifications')}>
          View All Notifications
        </MenuItem>
      </Menu>

      <Drawer
        variant="temporary"
        open={drawerOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{ '& .MuiDrawer-paper': { width: 240 } }}
      >
        {drawer}
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          pt: { xs: 8, sm: 9 },
          minHeight: '100vh',
        }}
      >
        <Container maxWidth="lg">{children}</Container>
      </Box>
    </>
  );
};

export default Layout;
