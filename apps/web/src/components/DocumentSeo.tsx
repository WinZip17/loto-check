import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE = 'Лотерейный светофор';
const DEFAULT_DESCRIPTION = 'Сервис статистики и уведомлений по лотереям РФ: светофор суперприза, шансы, таймер до тиража и сигналы к действию.';

type PageSeo = {
  title: string;
  description?: string;
  robots?: string;
};

function resolveSeo(pathname: string): PageSeo {
  if (pathname === '/') {
    return {
      title: `${SITE} — суперпризы и сигналы по лотереям РФ`,
      description: DEFAULT_DESCRIPTION,
      robots: 'index, follow',
    };
  }
  if (pathname.startsWith('/lotteries/')) {
    const code = decodeURIComponent(pathname.slice('/lotteries/'.length));
    return {
      title: `${code} — ${SITE}`,
      description: `Текущий суперприз, шансы и таймер до тиража: ${code}.`,
      robots: 'index, follow',
    };
  }
  if (pathname === '/login') {
    return { title: `Вход — ${SITE}`, robots: 'noindex, nofollow' };
  }
  if (pathname === '/register') {
    return { title: `Регистрация — ${SITE}`, robots: 'noindex, nofollow' };
  }
  if (pathname === '/profile' || pathname.startsWith('/admin')) {
    return { title: pathname.startsWith('/admin') ? `Админка — ${SITE}` : `Профиль — ${SITE}`, robots: 'noindex, nofollow' };
  }
  return {
    title: `Страница не найдена — ${SITE}`,
    description: 'Запрошенная страница не существует.',
    robots: 'noindex, follow',
  };
}

function setMeta(name: string, content: string, property = false) {
  const attr = property ? 'property' : 'name';
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Обновляет title / description / robots при смене маршрута (SPA). */
export function DocumentSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = resolveSeo(pathname);
    document.title = seo.title;
    setMeta('description', seo.description ?? DEFAULT_DESCRIPTION);
    setMeta('robots', seo.robots ?? 'index, follow');
    setMeta('og:title', seo.title, true);
    setMeta('og:description', seo.description ?? DEFAULT_DESCRIPTION, true);
  }, [pathname]);

  return null;
}
