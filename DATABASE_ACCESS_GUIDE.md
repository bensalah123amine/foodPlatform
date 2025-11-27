# 🍽️ Food Platform Database - Multiple Access Methods

## طرق فتح قاعدة البيانات

تم إعداد عدة طرق لفتح قاعدة البيانات وإدارتها:

## 🚀 الطرق المتاحة:

### 1. **الأداة التفاعلية البسيطة** (الأفضل)
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform
./scripts/simple_db_browser.sh
```

### 2. **الأداة التفاعلية المتقدمة**
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform
./scripts/database_browser.sh
```

### 3. **واجهة الويب** (إذا كان الخادم يعمل)
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform/database-browser
node server.js
# ثم افتح المتصفح: http://localhost:3001
```

### 4. **Prisma Studio** (إذا كان يعمل)
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform/prisma-studio-new
npx prisma studio
# ثم افتح المتصفح: http://localhost:5555
```

### 5. **الاتصال المباشر**
```bash
psql -U food_platform_user -d food_delivery
```

## 📊 الجداول المتاحة:

| الجدول | الوصف | العلاقات |
|---------|--------|-----------|
| **users** | المستخدمين (عملاء، مطاعم، سائقين) | Addresses, Orders, Reviews |
| **restaurants** | المطاعم | MenuItems, Orders, Reviews |
| **orders** | الطلبات | Customer, Restaurant, Driver, Items |
| **menu_items** | عناصر القائمة | Restaurant, Category, Options |
| **payments** | المدفوعات | Order |
| **user_addresses** | عناوين المستخدمين | User |
| **restaurant_reviews** | تقييمات المطاعم | Customer, Restaurant |
| **driver_reviews** | تقييمات السائقين | Customer, Driver |
| **favorite_restaurants** | المطاعم المفضلة | User, Restaurant |
| **favorite_menu_items** | العناصر المفضلة | User, MenuItem |
| **notifications** | الإشعارات | User |
| **user_wallets** | محافظ المستخدمين | User, Transactions |
| **driver_profiles** | ملفات السائقين | User |
| **driver_earnings** | أرباح السائقين | Driver |
| **order_tracking** | تتبع الطلبات | Order |
| **coupons** | الكوبونات | Usage |
| **coupon_usage** | استخدام الكوبونات | Coupon, User |
| **support_tickets** | تذاكر الدعم | User, Messages |
| **support_messages** | رسائل الدعم | Ticket, User |
| **push_tokens** | رموز الإشعارات | User |

## 🔍 استعلامات مفيدة:

### عرض جميع المستخدمين
```sql
SELECT id, email, full_name, role, is_verified 
FROM food_delivery.users;
```

### عرض جميع المطاعم
```sql
SELECT id, name, address, phone, is_active 
FROM food_delivery.restaurants;
```

### عرض جميع الطلبات
```sql
SELECT id, customer_id, restaurant_id, status, total_amount 
FROM food_delivery.orders;
```

### عرض إحصائيات قاعدة البيانات
```sql
SELECT 
    schemaname,
    tablename,
    n_tup_ins as inserts,
    n_tup_upd as updates,
    n_tup_del as deletes
FROM pg_stat_user_tables 
WHERE schemaname = 'food_delivery'
ORDER BY tablename;
```

## 🛠️ إدارة قاعدة البيانات:

### إعادة تشغيل PostgreSQL
```bash
brew services restart postgresql@14
```

### إيقاف PostgreSQL
```bash
brew services stop postgresql@14
```

### بدء PostgreSQL
```bash
brew services start postgresql@14
```

### نسخ احتياطي
```bash
pg_dump -U food_platform_user -d food_delivery > backup.sql
```

### استعادة النسخة الاحتياطية
```bash
psql -U food_platform_user -d food_delivery < backup.sql
```

## 📝 ملاحظات مهمة:

1. **الأمان**: كلمة المرور الحالية هي للبيئة التطويرية فقط
2. **النسخ الاحتياطيات**: يُنصح بعمل نسخ احتياطية دورية
3. **الأداء**: قاعدة البيانات محسنة للأداء مع الفهارس المناسبة
4. **الصلاحيات**: المستخدم لديه جميع الصلاحيات المطلوبة

## 🔧 استكشاف الأخطاء:

### مشكلة الاتصال
```bash
# تحقق من حالة PostgreSQL
brew services list | grep postgresql

# تحقق من الاتصال
pg_isready -h localhost -p 5432
```

### مشكلة الصلاحيات
```bash
# إعادة منح الصلاحيات
psql -U postgres -d food_delivery -c "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA food_delivery TO food_platform_user;"
```

## 📞 الدعم:

إذا واجهت أي مشاكل، تأكد من:
1. تشغيل PostgreSQL
2. صحة بيانات الاتصال
3. وجود الصلاحيات المطلوبة

---
🎉 **تم إعداد قاعدة البيانات بنجاح!** يمكنك الآن فتح قاعدة البيانات وإدارتها بسهولة باستخدام أي من الطرق المتاحة أعلاه.

