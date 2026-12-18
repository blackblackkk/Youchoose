const member = [
  ['nav [data-id="feed"]', 'Главная', 'Home',
    'Здесь объявления. Откройте карточку, чтобы прочитать её и откликнуться.',
    'Browse listings here. Open a listing to read it and reply.'],
  ['nav [data-act="post"]', 'Создать', 'Create',
    'Добавьте своё объявление и расскажите, кого или что ищете.',
    'Post a listing and say who or what you are looking for.'],
  ['nav [data-id="favorites"]', 'Избранное', 'Favorites',
    'Сохраняйте объявления сердечком, чтобы вернуться к ним позже.',
    'Tap the heart on listings you want to find again later.'],
  ['nav [data-id="chats"]', 'Чаты', 'Chats',
    'Здесь появятся диалоги по объявлениям.',
    'Find your conversations about listings here.'],
  ['nav [data-id="me"]', 'Профиль', 'Profile',
    'Здесь можно изменить анкету и аватар, посмотреть подписку и настройки.',
    'Edit your profile or avatar, or find your subscription and settings.'],
]

export function guideSteps({ view, dialog, preview = false }) {
  const u = view?.me
  if (!u || dialog || !view.access || view.entryStep) return []
  if (!preview && (!u.guide || u.guide.closed || u.role !== 'user')) return []
  return member
}
