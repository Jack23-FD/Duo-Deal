import { useState, useEffect, useRef } from 'react';
import { Typography, Avatar, Card, Button, List, Switch, Space, Divider, Modal, Form, Input, message } from 'antd';
import { User, Settings, Bell, Shield, LogOut, ChevronRight, Award, Lock, Trash2, Camera, Eye, EyeOff, Flame, Swords, CheckCircle2, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import PageSkeleton from '../components/PageSkeleton';
import PhotoCropModal from '../components/PhotoCropModal';
import { resolveAvatarUrl } from '../utils/avatar';
import { registerPushNotifications, unregisterPushNotifications } from '../utils/pushNotifications';
import { isAppInstalled, triggerPwaInstall, isIosDevice } from '../utils/pwaInstall';

const { Title, Text } = Typography;

const Profile = () => {
  const navigate = useNavigate();

  // Profile state
  const [userName, setUserName] = useState('Felix');
  const [userEmail, setUserEmail] = useState('');
  const [userAvatar, setUserAvatar] = useState(null);
  const [userBio, setUserBio] = useState('"Pair-habit warrior & daily builder."');
  const [streakDays, setStreakDays] = useState(0);
  const [totalDeals, setTotalDeals] = useState(0);
  const [completionRate, setCompletionRate] = useState(0);
  const [notificationsOn, setNotificationsOn] = useState(true);

  // Modal states
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const modalFileInputRef = useRef(null);

  // Forms
  const [editForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await api.get('/users/me');
        setUserName(res.data.username || 'Felix');
        setUserEmail(res.data.email || '');
        setUserBio(res.data.bio || '"Pair-habit warrior & daily builder."');
        setUserAvatar(res.data.profilePhotoUrl || null);
        setPhotoPreview(res.data.profilePhotoUrl || null);

        editForm.setFieldsValue({
          username: res.data.username || '',
          bio: res.data.bio || '',
          profilePhotoUrl: res.data.profilePhotoUrl || '',
        });

        const statsRes = await api.get('/users/me/achievements');
        setStreakDays(statsRes.data.streakDays ?? 0);
        setTotalDeals(statsRes.data.totalDeals ?? 0);
        setCompletionRate(statsRes.data.completionRate ? Math.round(statsRes.data.completionRate) : 0);
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleGalleryPhotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      message.error('Please select an image file from your gallery.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => message.error('Could not load selected image.');
    reader.onload = () => setCropImageSrc(reader.result);
    reader.readAsDataURL(file);
  };

  // ── Edit Profile ──────────────────────────────────────
  const handleEditProfile = async () => {
    try {
      const values = await editForm.validateFields();
      const nextPhoto = photoPreview ?? values.profilePhotoUrl ?? '';
      await api.put('/users/me', { username: values.username, bio: values.bio, profilePhotoUrl: nextPhoto });
      setUserAvatar(nextPhoto || null);
      setUserName(values.username);
      setUserBio(values.bio);
      try {
        const stored = localStorage.getItem('user_profile');
        if (stored) {
          const parsed = JSON.parse(stored);
          localStorage.setItem('user_profile', JSON.stringify({ ...parsed, username: values.username, bio: values.bio, profilePhotoUrl: nextPhoto }));
        }
      } catch { /* ignore storage parse errors */ }
      window.dispatchEvent(new Event('activity_saved'));
      message.success('Profile updated!');
      setEditProfileOpen(false);
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to update profile');
    }
  };

  // ── Change Password ───────────────────────────────────
  const handleChangePassword = async () => {
    try {
      const values = await passwordForm.validateFields();
      if (values.newPassword !== values.confirmPassword) {
        message.error('Passwords do not match!');
        return;
      }
      await api.put('/users/me/password', {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmNewPassword: values.confirmPassword
      });
      message.success('Password changed!');
      passwordForm.resetFields();
      setChangePasswordOpen(false);
    } catch (err) {
      message.error(err.response?.data?.message || 'Failed to change password');
    }
  };

  // ── Logout ────────────────────────────────────────────
  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    message.success('Logged out successfully!');
    navigate('/login');
  };

  // ── Delete Account ────────────────────────────────────
  const handleDeleteAccount = async () => {
    try {
      await api.delete('/users/me');
      localStorage.clear();
      message.success('Account deleted.');
      navigate('/login');
    } catch (err) {
      message.error('Failed to delete account');
    }
  };

  // ── Menu Items ────────────────────────────────────────
  const menuItems = [
    {
      icon: <User size={20} />,
      label: 'Edit Profile',
      onClick: () => setEditProfileOpen(true)
    },
    {
      icon: <Bell size={20} />,
      label: 'Notifications',
      suffix: (
        <Switch
          checked={notificationsOn}
          onChange={async (checked) => {
            setNotificationsOn(checked);
            if (checked) {
              const ok = await registerPushNotifications(true);
              if (ok) {
                message.success('Push notifications enabled!');
                api.post('/push/test').catch(() => {});
              } else {
                message.warning('Please allow notifications in browser settings.');
              }
            } else {
              await unregisterPushNotifications();
              message.info('Push notifications disabled.');
            }
          }}
        />
      )
    },
    {
      icon: <Shield size={20} />,
      label: 'Privacy & Security',
      onClick: () => setChangePasswordOpen(true)
    },
    {
      icon: <Award size={20} />,
      label: 'Achievements',
      onClick: () => setAchievementsOpen(true)
    },
    {
      icon: <Settings size={20} />,
      label: 'Settings',
      onClick: () => setSettingsOpen(true)
    },
    ...(!isAppInstalled()
      ? [
          {
            icon: <Download size={20} />,
            label: 'Install App',
            onClick: async () => {
              const res = await triggerPwaInstall();
              if (res === 'manual') {
                setInstallOpen(true);
              } else if (res === 'accepted') {
                message.success('Duo Deals installed!');
              }
            },
          },
        ]
      : []),
  ];

  if (loading) {
    return <PageSkeleton variant="profile" />;
  }

  return (
    <div style={{ padding: '10px 0', paddingBottom: '100px' }}>

      {/* ── Profile Header ── */}
      <div style={{ textAlign: 'center', padding: '20px 0' }}>
        <Avatar
          size={143}
          src={resolveAvatarUrl(userAvatar)}
          style={{ border: '4px solid white', boxShadow: '0 4px 16px rgba(0,0,0,0.12)', marginBottom: '16px' }}
        />
        <Title level={4} style={{ margin: 0, fontWeight: 800 }}>{userName} (Me)</Title>
        <Text type="secondary" style={{ display: 'block', marginBottom: '8px' }}>@{userEmail}</Text>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '0 auto 16px' }}>
          <Text style={{
            fontSize: 'var(--font-size-description)',
            color: 'var(--text-dark)',
            fontStyle: 'italic',
            fontWeight: 600,
            maxWidth: '280px',
            display: 'inline-block',
            padding: '8px 16px',
            borderRadius: '12px',
            background: 'var(--neu-surface)',
            border: 'var(--neu-border)',
            boxShadow: 'var(--neu-shadow-sm)',
          }}>
            {userBio}
          </Text>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '10px', marginBottom: '24px' }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: '24px', color: 'var(--primary-orange)' }}>{streakDays} Days</div>
            <Text type="secondary" style={{ fontSize: '15px', fontWeight: 600 }}>Streak</Text>
          </div>
          <div style={{ width: '1px', height: '44px', background: '#f0f0f0', alignSelf: 'center' }} />
          <div>
            <div style={{ fontWeight: 900, fontSize: '24px', color: '#007bff' }}>{totalDeals}</div>
            <Text type="secondary" style={{ fontSize: '15px', fontWeight: 600 }}>Total Deals</Text>
          </div>
          <div style={{ width: '1px', height: '44px', background: '#f0f0f0', alignSelf: 'center' }} />
          <div>
            <div style={{ fontWeight: 900, fontSize: '24px', color: '#52c41a' }}>
              {completionRate}<span style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>%</span>
            </div>
            <Text type="secondary" style={{ fontSize: '15px', fontWeight: 600 }}>Completed</Text>
          </div>
        </div>
      </div>

      {/* ── Menu ── */}
      <Card className="modern-card" style={{ padding: 0 }}>
        <List
          itemLayout="horizontal"
          dataSource={menuItems}
          renderItem={(item) => (
            <List.Item
              onClick={item.onClick}
              style={{ padding: '16px', cursor: item.onClick ? 'pointer' : 'default' }}
              extra={item.suffix || <ChevronRight size={16} color="#bfbfbf" />}
            >
              <Space size="large">
                <div style={{ color: 'var(--primary-orange)' }}>{item.icon}</div>
                <Text style={{ fontWeight: 500, fontSize: 'var(--font-size-description)' }}>{item.label}</Text>
              </Space>
            </List.Item>
          )}
        />
      </Card>

      {/* ── Logout Button ── */}
      <Button
        type="primary"
        danger
        block
        icon={<LogOut size={18} />}
        onClick={() => setLogoutOpen(true)}
        style={{
          marginTop: '20px',
          height: '50px',
          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
          border: 'none',
          color: '#ffffff',
          borderRadius: '14px',
          boxShadow: '0 6px 16px rgba(239, 68, 68, 0.28)',
          cursor: 'pointer',
          fontSize: '16px',
          fontWeight: 700,
        }}
      >
        Logout
      </Button>

      {/* ══════════════════════════════════════
          MODALS
      ══════════════════════════════════════ */}

      {/* Edit Profile Modal */}
      <Modal
        title="Edit Profile"
        open={editProfileOpen}
        onCancel={() => {
          setEditProfileOpen(false);
          setPhotoPreview(userAvatar);
        }}
        footer={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <div>
              {photoPreview && !photoPreview.includes('api.dicebear.com') && (
                <Button
                  danger
                  icon={<Trash2 size={14} />}
                  onClick={() => {
                    setPhotoPreview('');
                    editForm.setFieldsValue({ profilePhotoUrl: '' });
                  }}
                  style={{ borderRadius: 8, border: '1px solid #ef4444', fontWeight: 600 }}
                >
                  Remove Photo
                </Button>
              )}
            </div>
            <Space>
              <Button
                onClick={() => {
                  setEditProfileOpen(false);
                  setPhotoPreview(userAvatar);
                }}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                onClick={handleEditProfile}
                style={{ background: 'var(--primary-orange)', border: 'none' }}
              >
                Save
              </Button>
            </Space>
          </div>
        }
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="profilePhotoUrl" hidden>
            <Input />
          </Form.Item>

          {/* WhatsApp-style Gallery Photo Picker */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
            <input
              ref={modalFileInputRef}
              type="file"
              accept="image/*"
              onChange={handleGalleryPhotoChange}
              style={{ display: 'none' }}
            />
            <div
              role="button"
              tabIndex={0}
              aria-label="Choose profile photo from gallery"
              onClick={() => modalFileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  modalFileInputRef.current?.click();
                }
              }}
              style={{ position: 'relative', cursor: 'pointer', display: 'inline-block', outline: 'none' }}
            >
              <Avatar
                size={96}
                src={resolveAvatarUrl(photoPreview)}
                style={{ border: '3px solid #fff', boxShadow: 'var(--neu-shadow-sm)' }}
              />
              <span
                style={{
                  position: 'absolute',
                  right: 0,
                  bottom: 0,
                  width: 34,
                  height: 34,
                  borderRadius: '50%',
                  background: 'var(--primary-orange)',
                  border: '3px solid #fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
                }}
              >
                <Camera size={16} color="#ffffff" />
              </span>
            </div>
            <Text
              onClick={() => modalFileInputRef.current?.click()}
              style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: 'var(--primary-orange)', cursor: 'pointer' }}
            >
              Choose from Gallery
            </Text>
          </div>

          <Form.Item label="Username" name="username" rules={[{ required: true, message: 'Enter username' }]}>
            <Input placeholder="Enter username" style={{ borderRadius: 8 }} />
          </Form.Item>
          <Form.Item label="Bio" name="bio">
            <Input.TextArea placeholder="Write something about you..." rows={3} style={{ borderRadius: 8 }} />
          </Form.Item>
        </Form>
      </Modal>

      <PhotoCropModal
        open={!!cropImageSrc}
        imageSrc={cropImageSrc}
        onCancel={() => setCropImageSrc(null)}
        onApply={(dataUrl) => {
          setPhotoPreview(dataUrl);
          editForm.setFieldsValue({ profilePhotoUrl: dataUrl });
          setCropImageSrc(null);
        }}
      />

      {/* Change Password Modal */}
      <Modal
        title="Privacy & Security"
        open={changePasswordOpen}
        onOk={handleChangePassword}
        onCancel={() => { setChangePasswordOpen(false); passwordForm.resetFields(); }}
        okText="Change Password"
        okButtonProps={{ style: { background: 'var(--primary-orange)', border: 'none' } }}
      >
        <Form form={passwordForm} layout="vertical" size="large" requiredMark={false} style={{ marginTop: 16 }}>
          {[
            { name: 'currentPassword', label: 'Current Password', placeholder: 'Current password', message: 'Enter current password' },
            { name: 'newPassword', label: 'New Password', placeholder: 'New password', message: 'Enter new password' },
            { name: 'confirmPassword', label: 'Confirm New Password', placeholder: 'Confirm password', message: 'Confirm new password' },
          ].map((field) => (
            <Form.Item
              key={field.name}
              label={<span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-dark)' }}>{field.label}</span>}
              name={field.name}
              rules={[{ required: true, message: field.message }]}
              style={{ marginBottom: '14px' }}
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
                    flexShrink: 0,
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
                placeholder={field.placeholder}
                style={{
                  height: '54px',
                  fontSize: '17px',
                  borderRadius: '999px',
                  paddingLeft: '10px',
                  paddingRight: '14px',
                }}
              />
            </Form.Item>
          ))}
        </Form>
      </Modal>

      {/* Achievements Modal */}
      <Modal
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Award size={20} color="var(--primary-orange)" />
            <span>Achievements</span>
          </span>
        }
        open={achievementsOpen}
        onCancel={() => setAchievementsOpen(false)}
        footer={null}
      >
        <div style={{ padding: '12px 0' }}>
          {[
            {
              icon: <Flame size={22} color="var(--primary-orange)" />,
              iconBg: 'rgba(255, 140, 0, 0.12)',
              label: 'Current Streak',
              value: `${streakDays} Days`,
              color: 'var(--primary-orange)',
            },
            {
              icon: <Swords size={22} color="var(--secondary-blue)" />,
              iconBg: 'rgba(0, 123, 255, 0.12)',
              label: 'Total Deals',
              value: totalDeals,
              color: 'var(--secondary-blue)',
            },
            {
              icon: <CheckCircle2 size={22} color="#52c41a" />,
              iconBg: 'rgba(82, 196, 26, 0.12)',
              label: 'Completion Rate',
              value: (
                <>
                  {completionRate}
                  <span style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>%</span>
                </>
              ),
              color: '#52c41a',
            },
          ].map((item, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '14px 16px', marginBottom: 10,
              background: 'var(--neu-surface)', borderRadius: 16,
              border: 'var(--neu-border)',
              boxShadow: 'var(--neu-shadow-sm)',
            }}>
              <div style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: item.iconBg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <Text style={{ fontWeight: 700, fontSize: 'var(--font-size-subheading)', color: 'var(--text-dark)' }}>{item.label}</Text>
              </div>
              <Text style={{ fontWeight: 900, fontSize: 18, color: item.color }}>{item.value}</Text>
            </div>
          ))}
        </div>
      </Modal>

      {/* Settings Modal */}
      <Modal
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Settings size={20} color="var(--primary-orange)" />
            <span>Settings</span>
          </span>
        }
        open={settingsOpen}
        onCancel={() => setSettingsOpen(false)}
        footer={null}
      >
        <div style={{ padding: '16px 0' }}>
          {/* Delete Account */}
          <Button
            danger block
            icon={<Trash2 size={16} />}
            onClick={() => { setSettingsOpen(false); setDeleteAccountOpen(true); }}
            style={{ borderRadius: 12, height: 48, fontSize: 16, fontWeight: 700 }}
          >
            Delete Account
          </Button>
        </div>
      </Modal>

      {/* Logout Confirm Modal */}
      <Modal
        title="Logout"
        open={logoutOpen}
        centered
        onOk={handleLogout}
        onCancel={() => setLogoutOpen(false)}
        okText="Yes, Logout"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
      >
        <Text style={{ fontSize: 'var(--font-size-description)' }}>Are you sure you want to logout?</Text>
      </Modal>

      {/* Delete Account Confirm Modal */}
      <Modal
        title="Delete Account"
        open={deleteAccountOpen}
        centered
        onOk={handleDeleteAccount}
        onCancel={() => setDeleteAccountOpen(false)}
        okText="Yes, Delete"
        cancelText="Cancel"
        okButtonProps={{ danger: true }}
      >
        <Text style={{ fontSize: 'var(--font-size-description)' }}>Are you sure? This action is permanent and cannot be undone.</Text>
      </Modal>

      {/* Install App Guide Modal (for iOS / browsers without auto-prompt) */}
      <Modal
        title="Install Duo Deals"
        open={installOpen}
        centered
        onCancel={() => setInstallOpen(false)}
        footer={[
          <Button key="ok" type="primary" onClick={() => setInstallOpen(false)} style={{ borderRadius: 10 }}>
            Got it
          </Button>,
        ]}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {isIosDevice() ? (
            <>
              <Text style={{ fontSize: 'var(--font-size-description)' }}>
                1. Tap the <strong>Share</strong> button at the bottom of Safari.
              </Text>
              <Text style={{ fontSize: 'var(--font-size-description)' }}>
                2. Tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
              </Text>
            </>
          ) : (
            <>
              <Text style={{ fontSize: 'var(--font-size-description)' }}>
                1. Open your browser menu (<strong>⋮</strong> at the top right).
              </Text>
              <Text style={{ fontSize: 'var(--font-size-description)' }}>
                2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </Text>
            </>
          )}
        </div>
      </Modal>

    </div>
  );
};

export default Profile;
