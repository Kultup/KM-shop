/**
 * Повертає детермінований аватар (емодзі та фоновий градієнт) на основі імені користувача.
 */
export function getAvatarForUser(name: string | null | undefined) {
  const emojis = ['🧸', '🦁', '🐨', '🐯', '🐼', '🦊', '🐰', '🦄', '🦖', '🦉', '🐱', '🐶', '🐒', '🦋', '🐝', '🐢'];
  const gradients = [
    'from-pink-400 to-rose-400 dark:from-pink-500/20 dark:to-rose-500/20',
    'from-purple-400 to-indigo-400 dark:from-purple-500/20 dark:to-indigo-500/20',
    'from-blue-400 to-sky-400 dark:from-blue-500/20 dark:to-sky-500/20',
    'from-emerald-400 to-teal-400 dark:from-emerald-500/20 dark:to-teal-500/20',
    'from-amber-400 to-orange-400 dark:from-amber-500/20 dark:to-orange-500/20',
    'from-violet-400 to-fuchsia-400 dark:from-violet-500/20 dark:to-fuchsia-500/20',
    'from-cyan-400 to-blue-400 dark:from-cyan-500/20 dark:to-blue-500/20',
    'from-rose-400 to-orange-400 dark:from-rose-500/20 dark:to-orange-500/20',
  ];
  
  const targetName = name || 'Користувач';
  
  let hash = 0;
  for (let i = 0; i < targetName.length; i++) {
    hash = targetName.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const emojiIndex = Math.abs(hash) % emojis.length;
  const gradientIndex = Math.abs(hash) % gradients.length;
  
  return {
    emoji: emojis[emojiIndex],
    gradient: gradients[gradientIndex],
  };
}
