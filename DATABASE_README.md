# 🍽️ Food Platform Database

## قاعدة بيانات منصة توصيل الطعام

تم إعداد قاعدة البيانات بنجاح! إليك المعلومات المهمة:

## 📊 معلومات الاتصال

- **Host**: localhost
- **Port**: 5432
- **Database**: food_delivery
- **User**: food_platform_user
- **Password**: food_platform_password
- **Schema**: food_delivery

## 🚀 طرق فتح قاعدة البيانات

### 1. استخدام الأداة التفاعلية
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform
./scripts/open_database.sh
```

### 2. الاتصال المباشر
```bash
psql -U food_platform_user -d food_delivery
```

### 3. من التطبيق
```bash
cd backend
npm run dev
```

## 📋 الجداول المتاحة

| الجدول | الوصف |
|---------|--------|
| `users` | المستخدمين (عملاء، مطاعم، سائقين) |
| `restaurants` | المطاعم |
| `menu_items` | عناصر القائمة |
| `orders` | الطلبات |
| `payments` | المدفوعات |
| `driver_profiles` | ملفات السائقين |
| `notifications` | الإشعارات |
| `user_wallets` | محافظ المستخدمين |

## 🔍 استعلامات مفيدة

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

## 🛠️ إدارة قاعدة البيانات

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

## 📝 ملاحظات مهمة

1. **الأمان**: كلمة المرور الحالية هي للبيئة التطويرية فقط
2. **النسخ الاحتياطية**: يُنصح بعمل نسخ احتياطية دورية
3. **الأداء**: قاعدة البيانات محسنة للأداء مع الفهارس المناسبة
4. **الصلاحيات**: المستخدم لديه جميع الصلاحيات المطلوبة

## 🔧 استكشاف الأخطاء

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

## 📞 الدعم

إذا واجهت أي مشاكل، تأكد من:
1. تشغيل PostgreSQL
2. صحة بيانات الاتصال
3. وجود الصلاحيات المطلوبة

---
تم إنشاء قاعدة البيانات بنجاح! 🎉

