# 🍽️ Food Platform Database - Quick Start

## فتح قاعدة البيانات باستخدام Prisma Studio

### 🚀 الطريقة السريعة:
```bash
cd /Users/aminebensalah/myProjects/FoodPlatform
./scripts/start_prisma_studio.sh
```

### 🌐 الوصول إلى الواجهة:
- افتح المتصفح واذهب إلى: **http://localhost:5555**
- ستظهر لك واجهة Prisma Studio مع جميع الجداول

### 📊 الجداول المتاحة:
- **User** - المستخدمين (عملاء، مطاعم، سائقين)
- **Restaurant** - المطاعم  
- **Order** - الطلبات
- **MenuItem** - عناصر القائمة
- **Payment** - المدفوعات
- **UserAddress** - عناوين المستخدمين
- **RestaurantReview** - تقييمات المطاعم
- **DriverReview** - تقييمات السائقين
- **FavoriteRestaurant** - المطاعم المفضلة
- **Notification** - الإشعارات
- **UserWallet** - محافظ المستخدمين
- **DriverProfile** - ملفات السائقين
- **OrderTracking** - تتبع الطلبات
- **Coupon** - الكوبونات
- **SupportTicket** - تذاكر الدعم

### ✅ الميزات:
- عرض البيانات بصرياً
- إضافة وتعديل وحذف السجلات
- البحث والفلترة
- عرض العلاقات بين الجداول
- واجهة سهلة الاستخدام

### 🔧 استكشاف الأخطاء:
```bash
# تحقق من حالة PostgreSQL
brew services list | grep postgresql

# إعادة تشغيل PostgreSQL
brew services restart postgresql@14

# تحقق من الاتصال
psql -U food_platform_user -d food_delivery -c "SELECT 1;"
```

---
🎉 **تم إعداد Prisma Studio بنجاح!** يمكنك الآن فتح قاعدة البيانات بصرياً وإدارتها بسهولة.

