import React, { useEffect, useMemo, useState } from 'react'
import { Button, ConfigProvider, Layout, Menu, Spin, theme, message } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import {
  AppstoreOutlined,
  DashboardOutlined,
  FolderOpenOutlined,
  LineChartOutlined,
  LogoutOutlined,
  SlidersOutlined,
  BuildOutlined,
} from '@ant-design/icons'
import ProjectList from './components/ProjectList'
import LoginPage from './components/LoginPage'
import AnalysisPage, { type WorkspaceSection } from './pages/AnalysisPage'
import { authApi, type AuthUser, type Project } from './api'

const { Sider, Header, Content } = Layout

type ModuleKey = 'overview' | 'projects' | 'structure' | 'loads' | 'analysis' | 'results'

const moduleMeta: Record<ModuleKey, { label: string; icon: React.ReactNode; section?: WorkspaceSection }> = {
  overview: { label: '项目概览', icon: <DashboardOutlined />, section: 'overview' },
  projects: { label: '项目管理', icon: <FolderOpenOutlined /> },
  structure: { label: '结构建模', icon: <BuildOutlined />, section: 'structure' },
  loads: { label: '荷载输入', icon: <SlidersOutlined />, section: 'loads' },
  analysis: { label: '受力分析', icon: <LineChartOutlined />, section: 'analysis' },
  results: { label: '结果展示', icon: <AppstoreOutlined />, section: 'results' },
}

const moduleItems = (Object.entries(moduleMeta) as [ModuleKey, (typeof moduleMeta)[ModuleKey]][]).map(
  ([key, meta]) => ({
    key,
    icon: meta.icon,
    label: meta.label,
  })
)

const App: React.FC = () => {
  const [authChecking, setAuthChecking] = useState(true)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [activeModule, setActiveModule] = useState<ModuleKey>('overview')
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('auth_token')
    if (!token) {
      setAuthChecking(false)
      return
    }

    authApi
      .me()
      .then((user) => {
        setAuthUser(user)
      })
      .catch(() => {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
      })
      .finally(() => {
        setAuthChecking(false)
      })
  }, [])

  const handleLogin = ({ token, user }: { token: string; user: AuthUser }) => {
    localStorage.setItem('auth_token', token)
    localStorage.setItem('auth_user', JSON.stringify(user))
    setAuthUser(user)
    setAuthChecking(false)
    setActiveModule('overview')
  }

  const handleLogout = async () => {
    try {
      await authApi.logout()
    } finally {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('auth_user')
      setAuthUser(null)
      setActiveProject(null)
      setActiveModule('overview')
      message.success('已退出登录')
    }
  }

  const contentNode = useMemo(() => {
    if (activeModule === 'projects') {
      return (
        <div className="page-stack">
          <div className="page-card">
            <div className="page-card__title">项目管理</div>
            <div className="page-card__subtitle">项目列表来自数据库，可直接新建、选择和删除。</div>
          </div>
          <ProjectList
            key={refreshKey}
            activeId={activeProject?.id ?? null}
            onSelect={(project) => {
              setActiveProject(project)
              setActiveModule('overview')
            }}
            onRefresh={() => {
              setActiveProject(null)
              setRefreshKey((value) => value + 1)
            }}
          />
        </div>
      )
    }

    if (!activeProject) {
      return (
        <div className="empty-project">
          <div className="empty-project__card">
            <div className="empty-project__title">请先在“项目管理”中选择或新建项目</div>
            <div className="empty-project__desc">
              当前模块依赖真实项目数据。请选择一个结构工程后，再进入结构建模、荷载输入和结果展示。
            </div>
          </div>
        </div>
      )
    }

    const section = moduleMeta[activeModule].section ?? 'overview'
    return <AnalysisPage key={activeProject.id} project={activeProject} section={section} onUpdate={setActiveProject} />
  }, [activeModule, activeProject, refreshKey])

  if (authChecking) {
    return (
      <div className="boot-loading">
        <Spin size="large" />
      </div>
    )
  }

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1d4ed8',
          colorInfo: '#0f766e',
          colorSuccess: '#059669',
          colorWarning: '#d97706',
          colorError: '#dc2626',
          colorBgBase: '#f4f7fb',
          colorBgContainer: '#ffffff',
          colorBgElevated: '#ffffff',
          colorBorder: '#dbe4f0',
          colorText: '#0f172a',
          colorTextSecondary: '#475569',
          borderRadius: 12,
          fontFamily:
            '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Source Han Sans SC", system-ui, sans-serif',
        },
      }}
    >
      {!authUser ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <Layout className="workspace-shell">
          <Sider width={252} className="left-nav">
            <div className="left-nav__brand">
              <div className="left-nav__logo">
                <AppstoreOutlined />
              </div>
              <div>
                <div className="left-nav__title">建筑结构受力仿真分析软件</div>
                <div className="left-nav__subtitle">欢迎，{authUser.display_name}</div>
              </div>
            </div>
            <Menu
              mode="inline"
              selectedKeys={[activeModule]}
              items={moduleItems}
              onClick={({ key }) => {
                setActiveModule(key as ModuleKey)
              }}
            />
            <div className="left-nav__footer">
              <Button icon={<LogoutOutlined />} block onClick={handleLogout}>
                退出登录
              </Button>
            </div>
          </Sider>

          <Layout>
            <Header className="top-bar">
              <div>
                <div className="top-bar__title">{moduleMeta[activeModule].label}</div>
                <div className="top-bar__subtitle">点击左侧导航切换模块，右侧展示对应内容。</div>
              </div>
              <div className="top-bar__status">
                <span>后端 API 已连接</span>
                <span>SQLite 持久化中</span>
                <span>登录用户：{authUser.username}</span>
              </div>
            </Header>

            <Content className="app-content">{contentNode}</Content>
          </Layout>
        </Layout>
      )}
    </ConfigProvider>
  )
}

export default App
