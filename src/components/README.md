# 🫧 GlassCapsuleSwitcher (Liquid Frosted Glassmorphism Capsule Tab Switcher)

Универсальный, премиальный компонент капсульного переключателя в стиле **Liquid Frosted Glassmorphism** (Apple Pro / Linear / Raycast).

---

## 📦 Файлы компонента
- [`GlassCapsuleSwitcher.jsx`](./GlassCapsuleSwitcher.jsx) — React компонент
- [`GlassCapsuleSwitcher.css`](./GlassCapsuleSwitcher.css) — CSS анимация и эффекты размытия/стекла

---

## 🚀 Как использовать в любом React / Next.js / Vite проекте

### 1. Скопируйте оба файла:
Поместите `GlassCapsuleSwitcher.jsx` и `GlassCapsuleSwitcher.css` в папку `components/`.

### 2. Пример использования:

```jsx
import React, { useState } from 'react';
import GlassCapsuleSwitcher from './components/GlassCapsuleSwitcher';
import { Video, Music, Tv, Radio } from 'lucide-react';

const TABS = [
  { id: 'youtube', name: 'YouTube', icon: Video },
  { id: 'tiktok', name: 'TikTok', icon: Music },
  { id: 'twitch', name: 'Twitch', icon: Tv },
  { id: 'soundcloud', name: 'SoundCloud', icon: Radio },
];

export default function MyPage() {
  const [activeTab, setActiveTab] = useState('youtube');

  return (
    <div style={{ background: '#08090C', minHeight: '100vh', padding: '40px' }}>
      <GlassCapsuleSwitcher
        items={TABS}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id)}
        maxWidth={540}
      />
    </div>
  );
}
```

---

## ⚙️ Пропсы (Props):

| Проп | Тип | По умолчанию | Описание |
|---|---|---|---|
| `items` | `Array<{ id: string, name: string, icon?: Component }>` | `[]` | Массив табов/кнопок |
| `activeId` | `string` | `''` | ID текущего активного таба |
| `onChange` | `(id: string) => void` | `undefined` | Callback при переключении |
| `maxWidth` | `number` | `520` | Максимальная ширина капсулы в пикселях |
| `className`| `string` | `''` | Дополнительный класс для кастомизации |

---

## 🤖 Промпт для другой ИИ (скопируй и вставь):
> *"Вставь и адаптируй компонент GlassCapsuleSwitcher из предоставленных файлов GlassCapsuleSwitcher.jsx и GlassCapsuleSwitcher.css в мой проект для переключения разделов [Укажи нужные табы]. Сохрани эффект матового стекла и плавное скольжение капсулы."*
