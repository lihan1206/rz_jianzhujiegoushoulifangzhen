import React, { useState } from 'react'
import { Button, Card, Form, Input, Typography, message } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { authApi, type AuthUser } from '../api'

interface LoginPageProps {
  onLogin: (payload: { token: string; user: AuthUser }) => void
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    const values = await form.validateFields()
    setLoading(true)
    try {
      const result = await authApi.login(values.username, values.password)
      onLogin({ token: result.token, user: result.user })
      message.success(`欢迎回来，${result.user.display_name}！`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-screen__art">
       
        <h1>建筑结构受力仿真分析软件</h1>
        <div className="login-screen__features">
          <span>项目管理</span>
          <span>荷载输入</span>
          <span>受力计算</span>
          <span>结果导出</span>
        </div>
      </div>

      <Card className="login-card">
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          用户登录
        </Typography.Title>
       

        <Form form={form} layout="vertical" size="large" onFinish={handleSubmit}>
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
            initialValue="admin"
          >
            <Input prefix={<UserOutlined />} placeholder="请输入用户名" autoComplete="username" />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[{ required: true, message: '请输入密码' }]}
            initialValue="123456"
          >
            <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            登录进入系统
          </Button>
        </Form>
      </Card>
    </div>
  )
}

export default LoginPage
