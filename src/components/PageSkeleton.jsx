const SkeletonBar = ({ width = '100%', height = 14, radius = 8, style }) => (
  <div
    className="neu-skeleton-block"
    style={{ width, height, borderRadius: radius, ...style }}
  />
);

/**
 * Page-aware Neumorphism 2.0 loading skeleton matching each route's layout.
 */
const PageSkeleton = ({ variant = 'home' }) => {
  if (variant === 'activity') {
    return (
      <div aria-busy="true" aria-label="Loading activities">
        {/* Solo Deal Section Skeleton */}
        <div className="neu-skeleton-card" style={{ padding: '20px 16px', marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <SkeletonBar width={120} height={18} />
              <SkeletonBar width={140} height={12} />
            </div>
            <SkeletonBar width={38} height={38} radius={12} />
          </div>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 12px',
                borderRadius: 16,
                background: 'rgba(248, 249, 250, 0.7)',
                marginBottom: i < 2 ? 10 : 0,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <SkeletonBar width="62%" height={15} />
                <SkeletonBar width="32%" height={12} />
              </div>
              <SkeletonBar width={96} height={32} radius={12} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'challenges') {
    return (
      <div aria-busy="true" aria-label="Loading deals" style={{ padding: '16px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <SkeletonBar width={150} height={26} />
          <SkeletonBar width={96} height={36} radius={14} />
        </div>
        {[0, 1].map((i) => (
          <div key={i} className="neu-skeleton-card" style={{ padding: '20px', marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <SkeletonBar width={140} height={18} />
              <SkeletonBar width={74} height={22} radius={99} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <SkeletonBar width="70%" height={14} />
                <SkeletonBar width="50%" height={24} />
              </div>
              <SkeletonBar width={42} height={42} radius="50%" />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                <SkeletonBar width="70%" height={14} />
                <SkeletonBar width="50%" height={24} />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'profile') {
    return (
      <div aria-busy="true" aria-label="Loading profile" style={{ padding: '10px 0 80px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '20px 0', gap: 12 }}>
          <SkeletonBar width={100} height={100} radius="50%" />
          <SkeletonBar width={140} height={20} />
          <SkeletonBar width={210} height={14} />
        </div>
        <div
          className="neu-skeleton-card"
          style={{ padding: '18px 16px', marginBottom: 22, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}
        >
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <SkeletonBar width={44} height={22} />
              <SkeletonBar width={64} height={12} />
            </div>
          ))}
        </div>
        <div className="neu-skeleton-card" style={{ padding: '12px 16px' }}>
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 4px',
                borderBottom: i < 3 ? '1px solid rgba(219, 219, 219, 0.45)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <SkeletonBar width={32} height={32} radius={10} />
                <SkeletonBar width={130} height={15} />
              </div>
              <SkeletonBar width={18} height={18} radius={6} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default: 'home'
  return (
    <div aria-busy="true" aria-label="Loading home">
      {/* Greeting Header Skeleton */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28, padding: '8px 0' }}>
        <SkeletonBar width={50} height={50} radius="50%" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBar width={150} height={22} />
          <SkeletonBar width={95} height={16} />
        </div>
      </div>

      {/* Stats Board Skeleton */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
        {[0, 1].map((i) => (
          <div key={i} className="neu-skeleton-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <SkeletonBar width={22} height={22} radius={6} />
            <SkeletonBar width="65%" height={12} />
            <SkeletonBar width="50%" height={24} />
          </div>
        ))}
      </div>

      {/* Ongoing Deals Skeleton */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <SkeletonBar width={130} height={20} />
        <SkeletonBar width={60} height={14} />
      </div>
      <div className="neu-skeleton-card" style={{ padding: '24px 20px', marginBottom: 28, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '36%' }}>
          <SkeletonBar width="80%" height={14} />
          <SkeletonBar width="55%" height={26} />
        </div>
        <SkeletonBar width={40} height={40} radius="50%" />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, width: '36%' }}>
          <SkeletonBar width="80%" height={14} />
          <SkeletonBar width="55%" height={26} />
        </div>
      </div>

      {/* Today's Tasks Skeleton */}
      <SkeletonBar width={140} height={20} style={{ marginBottom: 16 }} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="neu-skeleton-card" style={{ padding: '16px', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <SkeletonBar width="68%" height={15} />
          <SkeletonBar width="30%" height={12} />
        </div>
      ))}
    </div>
  );
};

export default PageSkeleton;
