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
  if (!u || (!preview && (!u.guide || u.guide.closed || u.role !== 'user'))) return null
  if (dialog === 'other') return null
  if (view.access && !dialog) return { stage: 'member', steps: member }
  if (u.guide?.entry) return null
  if (dialog === 'register') return { stage: 'entry', steps: [[
    '', 'С чего начать', 'Getting started',
    'Выберите вариант регистрации. Приложение покажет следующий шаг.',
    'Choose a registration option. The app will show you the next step.',
  ]] }
  const descriptions = {
    payment: ['.entry-progress .payment-card', 'Доступ к ленте', 'Feed access',
      'Выберите срок подписки или введите промокод, если он у вас есть.',
      'Choose a subscription period or apply a promo code if you have one.'],
    consent: ['.entry-progress [data-act="privacy"]', 'Верификация', 'Verification',
      'Пройдите короткую проверку, чтобы открыть доступ к объявлениям.',
      'Complete a quick check to access listings.'],
    media: ['.entry-progress', 'Фото и видео', 'Photo and video',
      'Следуйте инструкции на экране, чтобы отправить фото и короткое видео на проверку.',
      'Follow the on-screen instructions to submit a photo and a short video for review.'],
    pending: ['.entry-progress [data-act="refresh"]', 'Статус проверки', 'Review status',
      'Здесь можно проверить, одобрена ли анкета.',
      'Check whether your profile has been approved here.'],
    details: ['.entry-progress [data-act="profile"]', 'Заполните анкету', 'Complete your profile',
      'После анкеты откроется форма вашего первого объявления.',
      'After completing your profile, you can create your first listing.'],
  }
  return { stage: 'entry', steps: [descriptions[view.entryStep] || [
    'main [data-act="chooseSex"]', 'Начните отсюда', 'Start here',
    'Нажмите выделенную кнопку, чтобы начать регистрацию.',
    'Tap the highlighted button to start registration.',
  ]] }
}
