export const DEFAULT_CATEGORIES: { name: string; emoji: string; kind: 'income' | 'expense' }[] = [
  { name: 'Groceries', emoji: '🛒', kind: 'expense' },
  { name: 'Eating out', emoji: '🍜', kind: 'expense' },
  { name: 'Transport & fuel', emoji: '⛽', kind: 'expense' },
  { name: 'Bills & utilities', emoji: '💡', kind: 'expense' },
  { name: 'Rent', emoji: '🏠', kind: 'expense' },
  { name: 'Mobile & internet', emoji: '📱', kind: 'expense' },
  { name: 'Health', emoji: '💊', kind: 'expense' },
  { name: 'Shopping', emoji: '🛍️', kind: 'expense' },
  { name: 'Family', emoji: '👨‍👩‍👧', kind: 'expense' },
  { name: 'Education', emoji: '📚', kind: 'expense' },
  { name: 'Fun & outings', emoji: '🎬', kind: 'expense' },
  { name: 'Charity', emoji: '🤲', kind: 'expense' },
  { name: 'Gifts', emoji: '🎁', kind: 'expense' },
  { name: 'Business costs', emoji: '💼', kind: 'expense' },
  { name: 'Other', emoji: '✨', kind: 'expense' },
  { name: 'Salary', emoji: '💰', kind: 'income' },
  { name: 'Business income', emoji: '🏢', kind: 'income' },
  { name: 'Freelance', emoji: '💻', kind: 'income' },
  { name: 'Profit & returns', emoji: '📈', kind: 'income' },
  { name: 'Gift received', emoji: '🎁', kind: 'income' },
  { name: 'Other income', emoji: '✨', kind: 'income' },
];

export const DEFAULT_WORKSPACES = [
  { name: 'Office', emoji: '💼', color: '#7D9BB5' },
  { name: 'My Companies', emoji: '🏢', color: '#C8775A' },
  { name: 'Personal Projects', emoji: '🌱', color: '#7FA07A' },
];

export const ACCOUNT_TYPES: { key: string; label: string; emoji: string }[] = [
  { key: 'cash', label: 'Cash', emoji: '💵' },
  { key: 'bank', label: 'Bank', emoji: '🏦' },
  { key: 'wallet', label: 'Mobile wallet', emoji: '📲' },
  { key: 'card', label: 'Card', emoji: '💳' },
  { key: 'savings', label: 'Savings', emoji: '🐷' },
  { key: 'other', label: 'Other', emoji: '👛' },
];

export const EMOJI_CHOICES = [
  '💼', '🏢', '🌱', '🚀', '🎨', '📚', '🏠', '💡', '🛠️', '📈', '🧠', '❤️',
  '🎯', '✈️', '🚗', '📱', '💻', '🕌', '🎓', '💍', '🏖️', '🐷', '🎁', '⭐',
  '🍜', '🛒', '⛽', '💊', '🎬', '🤲', '🧾', '📦', '🧵', '☕', '🌙', '✨',
];
