export const FITZONE_IMAGES = {
  hero: '/src/assets/images/hero_gym_athlete_1797937976132.jpg',
  chest: '/src/assets/images/workout_chest_press_1797937976438.jpg',
  back: '/src/assets/images/workout_back_pull_1797937975481.jpg',
  legs: '/src/assets/images/workout_legs_squat_1797937977496.jpg',
  abs: '/src/assets/images/workout_abs_core_1797937977690.jpg',
  meal: '/src/assets/images/nutrition_meal_prep_1797937975610.jpg',
} as const;

export function resolveWorkoutImage(
  key: 'hero' | 'chest' | 'back' | 'legs' | 'abs' | 'shoulder' | 'arms'
): string | null {
  switch (key) {
    case 'hero':
      return FITZONE_IMAGES.hero;
    case 'chest':
      return FITZONE_IMAGES.chest;
    case 'back':
      return FITZONE_IMAGES.back;
    case 'legs':
      return FITZONE_IMAGES.legs;
    case 'abs':
      return FITZONE_IMAGES.abs;
    default:
      return null;
  }
}

export const AVATAR_PRESETS = [
  { id: 'av1', label: 'Obsidian Lime', bg: 'from-[#A3FF12] to-[#3B7A00]', initialsColor: 'text-[#08090A]' },
  { id: 'av2', label: 'Carbon Steel', bg: 'from-[#3F4754] to-[#171A1E]', initialsColor: 'text-[#F4F5F6]' },
  { id: 'av3', label: 'Arctic Pulse', bg: 'from-[#E2E8F0] to-[#64748B]', initialsColor: 'text-[#08090A]' },
  { id: 'av4', label: 'Volt Surge', bg: 'from-[#D4FF70] to-[#69A800]', initialsColor: 'text-[#08090A]' },
];
