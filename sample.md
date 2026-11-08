---
title: Markdown Viewer — دليل الميزات
author: Markdown Viewer
tags: [markdown, عربي, demo]
version: 2.0
---

# Markdown Viewer — دليل الميزات

أهلاً بك! هذا الملف يعرض كل ميزات الإضافة. النص العربي يظهر من اليمين لليسار تلقائياً، والإنجليزي من اليسار لليمين.

This paragraph is in English with **bold**, *italic*, ~~strikethrough~~, `inline code`, <kbd>Ctrl</kbd>+<kbd>S</kbd> and a [link](https://example.com). :rocket: :sparkles: :tada:

> [!TIP]
> اضغط <kbd>?</kbd> لعرض كل اختصارات لوحة المفاتيح، و <kbd>/</kbd> للبحث.

## صناديق التنبيه (Alerts)

> [!NOTE]
> معلومة مفيدة يجب أن يعرفها القارئ.

> [!IMPORTANT]
> Key information users need to know.

> [!WARNING]
> تحذير: انتبه قبل المتابعة.

> [!CAUTION]
> Negative potential consequences of an action.

## الرسومات (Mermaid)

```mermaid
flowchart LR
    A[Open .md file] --> B{Extension enabled?}
    B -- Yes --> C[Rendered page]
    B -- No --> D[Plain text]
    C --> E[Search / Edit / Export]
```

```mermaid
sequenceDiagram
    participant U as User
    participant V as Viewer
    U->>V: Edit file and save
    V-->>U: Auto-reload ✓
```

## المعادلات الرياضية (KaTeX)

معادلة داخل السطر: $E = mc^2$ وأيضاً $\sqrt{a^2 + b^2}$.

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

$$
f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!}(x-a)^n
$$

Prices like $5 and $10 stay as plain text.

## قائمة المهام

اضغط على أي مربع — الحالة تُحفظ تلقائياً:

- [x] تثبيت الإضافة
- [x] تفعيل Allow access to file URLs
- [ ] تجربة البحث بالعربي
- [ ] تجربة وضع التحرير (اضغط E)
- [ ] تصدير الملف كـ HTML

## الكود

```javascript
// Syntax highlighting + copy button
function greet(name) {
  const msg = `Hello, ${name}!`;
  return msg.toUpperCase();
}
```

```python
def fib(n: int) -> int:
    """Return the n-th Fibonacci number."""
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

## الجداول

| الميزة | الاختصار | الحالة |
|--------|:-------:|-------:|
| البحث | `/` | :white_check_mark: |
| التحرير | `E` | :white_check_mark: |
| وضع التركيز | `F` | :white_check_mark: |
| الثيمات | `D` | :white_check_mark: |

## أقسام قابلة للطي

مرّر الماوس على أي عنوان واضغط على السهم بجانبه لطي القسم.

### قسم فرعي أول

محتوى القسم الفرعي الأول.

### قسم فرعي ثاني

محتوى القسم الفرعي الثاني.

## اقتباس

> البساطة هي قمة التطور.
> — ليوناردو دافنشي

---

النهاية :wave:
