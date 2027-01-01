import { useState } from 'react';
import { Form, Input, Button, Typography, message, Modal } from 'antd';
import { User, Lock, ArrowRight, Mail, Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../utils/api';

const { Text } = Typography;

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  
  // Forgot Password Simulation State
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 = Request, 2 = Email Delivery Simulation, 3 = Reset Password Form
  const [forgotLoading, setForgotLoading] = useState(false);
  const [resetUsername, setResetUsername] = useState('');
  const [resetEmailAddress, setResetEmailAddress] = useState('');
  const [forgotForm] = Form.useForm();
  const [newPasswordForm] = Form.useForm();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        usernameOrEmail: values.username,
        password: values.password
      });
      
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user_profile', JSON.stringify(res.data.user));
      message.success('Login successful!');
      
      window.dispatchEvent(new Event('activity_saved'));
      setTimeout(() => {
        navigate('/');
      }, 1000);
    } catch (err) {
      console.error('Login failed:', err);
      message.error(err.response?.data?.message || 'Login failed: Invalid username or password');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (values) => {
    setForgotLoading(true);
    // Simulating endpoint checking / email sending
    setTimeout(() => {
      setForgotLoading(false);
      setResetUsername(values.email.split('@')[0]);
      setResetEmailAddress(values.email.includes('@') ? values.email : `${values.email}@duodeals.com`);
      setForgotStep(2);
      message.success('Simulated email delivered to your inbox!');
    }, 1200);
  };

  const handleResetPassword = async (values) => {
    setForgotLoading(true);
    try {
      // Hit the real backend password reset endpoint we just added!
      await api.post('/auth/reset-password', {
        usernameOrEmail: resetEmailAddress,
        newPassword: values.newPassword
      });

      setForgotLoading(false);
      setForgotOpen(false);
      setForgotStep(1);
      forgotForm.resetFields();
      newPasswordForm.resetFields();

      Modal.success({
        title: 'Password Updated!',
        content: 'Your password has been successfully reset in the database. You can now log in using your new password!',
        okButtonProps: { style: { background: 'var(--gradient-orange)', border: 'none' } }
      });
    } catch (err) {
      console.error('Password reset failed:', err);
      message.error(err.response?.data?.message || 'Failed to reset password. Please check your credentials.');
      setForgotLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { 
        duration: 0.6, 
        ease: "easeOut",
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 }
  };

  return (
    <div className="login-container" style={{ 
      minHeight: 'var(--app-full-height)', 
      display: 'flex', 
      flexDirection: 'column', 
      justifyContent: 'center',
      padding: '20px 16px',
      background: 'var(--bg-gray)'
    }}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        style={{ width: '100%', maxWidth: '400px', margin: '0 auto' }}
      >
        <motion.div variants={itemVariants}>
          <div style={{ overflow: 'visible' }}>
            {/* Top Hero Section: Welcome Back + Large Logo + Duo Deals */}
            <div style={{ padding: '4px 12px 10px', textAlign: 'center' }}>
              <h1 style={{
                margin: 0,
                fontSize: '28px',
                fontWeight: 800,
                color: 'var(--text-dark)',
                letterSpacing: '-0.6px',
                lineHeight: 1.15
              }}>
                Welcome Back
              </h1>
              <Text style={{ fontSize: '17px', color: 'var(--text-gray)', display: 'block', marginTop: '4px' }}>
                Login to continue your journey
              </Text>

              <div style={{ marginTop: '-14px', marginBottom: '-16px', display: 'flex', justifyContent: 'center' }}>
                <img
                  src="/logo.webp"
                  alt="Duo Deals logo"
                  style={{
                    width: '340px',
                    height: '310px',
                    maxWidth: '100%',
                    display: 'block',
                    objectFit: 'contain',
                    mixBlendMode: 'multiply'
                  }}
                />
              </div>

              <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 800, letterSpacing: '-0.4px', marginTop: '0px' }}>
                <span style={{ color: 'var(--primary-orange)' }}>Duo</span>{' '}
                <span style={{ color: 'var(--secondary-blue)' }}>Deals</span>
              </div>
            </div>

            {/* Overlapping Raised Form Card */}
            <div
              style={{
                background: 'var(--neu-surface)',
                borderRadius: 'var(--radius-lg)',
                padding: '24px 22px',
                position: 'relative',
                zIndex: 2,
                boxShadow: 'var(--neu-shadow)',
                border: 'var(--neu-border)'
              }}
            >
              <Form 
                name="login" 
                onFinish={onFinish} 
                layout="vertical" 
                size="large"
                requiredMark={false}
              >
                <Form.Item
                  name="username"
                  rules={[{ required: true, message: 'Please input your email or username!' }]}
                  style={{ marginBottom: '12px' }}
                >
                  <Input 
                    prefix={
                      <span style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '50%',
                        background: 'var(--primary-orange)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '8px',
                        flexShrink: 0
                      }}>
                        <User size={15} color="#ffffff" />
                      </span>
                    }
                    placeholder="Email or Username" 
                    style={{
                      height: '54px',
                      fontSize: '17px',
                      borderRadius: '999px',
                      paddingLeft: '10px',
                      paddingRight: '16px'
                    }}
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[{ required: true, message: 'Please input your password!' }]}
                  style={{ marginBottom: '10px' }}
                >
                  <Input.Password 
                    prefix={
                      <span style={{
                        width: '30px',
                        height: '30px',
                        borderRadius: '50%',
                        background: 'var(--primary-orange)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '8px',
                        flexShrink: 0
                      }}>
                        <Lock size={15} color="#ffffff" />
                      </span>
                    }
                    iconRender={(visible) => (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          background: visible ? 'rgba(255, 140, 0, 0.12)' : 'transparent',
                          cursor: 'pointer',
                        }}
                      >
                        {visible ? (
                          <Eye size={18} color="var(--primary-orange)" strokeWidth={2.2} />
                        ) : (
                          <EyeOff size={18} color="var(--text-gray)" strokeWidth={2} />
                        )}
                      </span>
                    )}
                    placeholder="Password" 
                    style={{
                      height: '54px',
                      fontSize: '17px',
                      borderRadius: '999px',
                      paddingLeft: '10px',
                      paddingRight: '16px'
                    }}
                  />
                </Form.Item>

                <div style={{ textAlign: 'right', marginBottom: '18px' }}>
                  <Text 
                    type="link" 
                    onClick={() => setForgotOpen(true)}
                    style={{ fontSize: '15px', fontWeight: 600, cursor: 'pointer', color: 'var(--secondary-blue)' }}
                  >
                    Forgot Password?
                  </Text>
                </div>

                <Form.Item style={{ marginBottom: '14px' }}>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    block 
                    loading={loading}
                    className="login-pill-btn"
                    style={{
                      height: '56px',
                      fontSize: '19px',
                      fontWeight: 700,
                      color: '#ffffff'
                    }}
                    icon={<ArrowRight size={20} color="#ffffff" />}
                    iconPlacement="end"
                  >
                    Login
                  </Button>
                </Form.Item>
              </Form>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <Text style={{ fontSize: '16px', color: 'var(--text-gray)' }}>
                  Don&apos;t have an account?{' '}
                  <Text
                    strong
                    type="link"
                    onClick={() => navigate('/register')}
                    style={{ fontSize: '16px', color: 'var(--secondary-blue)', cursor: 'pointer' }}
                  >
                    Sign Up
                  </Text>
                </Text>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Forgot Password Step-by-Step Simulation Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
            <span style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
              {forgotStep === 1 && 'Reset Password'}
              {forgotStep === 2 && '📨 Simulated Inbox (1 New Email)'}
              {forgotStep === 3 && '🔒 Set New Password'}
            </span>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
              {forgotStep === 1 && 'We will simulate sending a recovery link'}
              {forgotStep === 2 && 'Double-click the action button below to simulation-bypass'}
              {forgotStep === 3 && 'This updates your actual account credentials'}
            </span>
          </div>
        }
        open={forgotOpen}
        onCancel={() => {
          if (!forgotLoading) {
            setForgotOpen(false);
            setForgotStep(1);
            forgotForm.resetFields();
            newPasswordForm.resetFields();
          }
        }}
        footer={null}
        centered
        styles={{ body: { paddingTop: '16px' } }}
      >
        {forgotStep === 1 && (
          <Form
            form={forgotForm}
            onFinish={handleForgotSubmit}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="email"
              label={<Text strong style={{ fontSize: '12px', color: '#64748b' }}>EMAIL OR USERNAME</Text>}
              rules={[
                { required: true, message: 'Please input your email or username!' }
              ]}
            >
              <Input 
                prefix={<Mail size={18} color="#bfbfbf" style={{ marginRight: '8px' }} />} 
                placeholder="e.g. Jack-23 or jack@example.com"
                style={{ borderRadius: '12px' }}
              />
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
              <Button 
                onClick={() => {
                  setForgotOpen(false);
                  forgotForm.resetFields();
                }}
                disabled={forgotLoading}
                style={{ borderRadius: '10px', fontWeight: 600 }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={forgotLoading}
                style={{ borderRadius: '10px', fontWeight: 600, background: 'var(--gradient-orange)', border: 'none' }}
              >
                Send Link
              </Button>
            </div>
          </Form>
        )}

        {forgotStep === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '20px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1.5px solid #e2e8f0', paddingBottom: '12px', marginBottom: '16px', fontSize: '13px', color: '#64748b' }}>
                <div>
                  <strong>From:</strong> security@duodeals.com
                </div>
                <div>
                  <strong>To:</strong> {resetEmailAddress}
                </div>
              </div>
              <h4 style={{ margin: '0 0 10px', fontSize: '15px', color: '#0f172a', fontWeight: 800 }}>🔑 Reset your Duo Deals Password</h4>
              <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.6, marginBottom: '24px' }}>
                Hi there,<br /><br />
                We received a request to reset your password for the Duo Deals account linked to <strong>{resetUsername}</strong>.<br />
                To proceed, click the button below to secure your account and set a new password:
              </p>
              <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                <Button
                  type="primary"
                  onClick={() => setForgotStep(3)}
                  style={{
                    background: 'linear-gradient(135deg, #ff8c00, #007bff)',
                    border: 'none',
                    borderRadius: '12px',
                    fontWeight: 700,
                    height: '44px',
                    padding: '0 28px',
                    boxShadow: '0 4px 14px rgba(255, 140, 0, 0.25)',
                    cursor: 'pointer'
                  }}
                >
                  Reset Password Now
                </Button>
              </div>
              <p style={{ fontSize: '11px', color: '#94a3b8', margin: 0, textAlign: 'center' }}>
                If you did not request this, you can safely ignore this email.
              </p>
            </div>
          </div>
        )}

        {forgotStep === 3 && (
          <Form
            form={newPasswordForm}
            onFinish={handleResetPassword}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="newPassword"
              label={<Text strong style={{ fontSize: '12px', color: '#64748b' }}>NEW PASSWORD</Text>}
              rules={[
                { required: true, message: 'Please input your new password!' },
                { min: 6, message: 'Password must be at least 6 characters!' }
              ]}
            >
              <Input.Password 
                prefix={<Lock size={18} color="#bfbfbf" style={{ marginRight: '8px' }} />} 
                placeholder="At least 6 characters"
                style={{ borderRadius: '12px' }}
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={<Text strong style={{ fontSize: '12px', color: '#64748b' }}>CONFIRM NEW PASSWORD</Text>}
              dependencies={['newPassword']}
              rules={[
                { required: true, message: 'Please confirm your new password!' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Passwords do not match!'));
                  },
                }),
              ]}
            >
              <Input.Password 
                prefix={<Lock size={18} color="#bfbfbf" style={{ marginRight: '8px' }} />} 
                placeholder="Repeat new password"
                style={{ borderRadius: '12px' }}
              />
            </Form.Item>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '24px' }}>
              <Button 
                onClick={() => {
                  setForgotStep(2);
                  newPasswordForm.resetFields();
                }}
                disabled={forgotLoading}
                style={{ borderRadius: '10px', fontWeight: 600 }}
              >
                Back
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={forgotLoading}
                style={{ borderRadius: '10px', fontWeight: 600, background: 'var(--gradient-orange)', border: 'none' }}
              >
                Update Password
              </Button>
            </div>
          </Form>
        )}
      </Modal>
      <style dangerouslySetInnerHTML={{ __html: `
        .login-pill-btn.ant-btn-primary {
          border-radius: 999px !important;
        }
      ` }} />
    </div>
  );
};

export default Login;

