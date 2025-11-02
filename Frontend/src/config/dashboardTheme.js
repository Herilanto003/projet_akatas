// Configuration des thèmes et couleurs pour les tableaux de bord

export const dashboardThemes = {
  admin: {
    primary: 'from-red-500 to-pink-600',
    secondary: 'bg-red-50',
    accent: 'text-red-600',
    card: 'border-red-200',
    button: 'bg-red-500 hover:bg-red-600',
    icon: 'text-red-500'
  },
  patient: {
    primary: 'from-blue-500 to-cyan-600',
    secondary: 'bg-blue-50',
    accent: 'text-blue-600',
    card: 'border-blue-200',
    button: 'bg-blue-500 hover:bg-blue-600',
    icon: 'text-blue-500'
  },
  practicien: {
    primary: 'from-green-500 to-emerald-600',
    secondary: 'bg-green-50',
    accent: 'text-green-600',
    card: 'border-green-200',
    button: 'bg-green-500 hover:bg-green-600',
    icon: 'text-green-500'
  }
};

export const chartColors = {
  primary: ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'],
  status: {
    confirmed: '#10B981',
    pending: '#F59E0B',
    cancelled: '#EF4444',
    completed: '#3B82F6'
  },
  orders: {
    paid: '#10B981',
    pending: '#F59E0B',
    cancelled: '#EF4444',
    shipped: '#3B82F6'
  }
};

export const animationConfig = {
  stagger: 0.1,
  duration: 0.6,
  ease: "easeOut",
  delays: {
    cards: [0, 0.1, 0.2, 0.3],
    charts: [0.5, 0.6, 0.7, 0.8],
    content: [0.8, 0.9, 1.0, 1.1]
  }
};

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
};

export const spacing = {
  xs: '0.5rem',
  sm: '1rem',
  md: '1.5rem',
  lg: '2rem',
  xl: '3rem',
  '2xl': '4rem'
};

export default {
  dashboardThemes,
  chartColors,
  animationConfig,
  breakpoints,
  spacing
};
