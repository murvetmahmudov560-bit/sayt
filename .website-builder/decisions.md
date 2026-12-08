# Layihə qərarları

## 7 dekabr 2026

- `website-builder(1).zip` arxivindəki təlimatla ilkin araşdırma mərhələsi başladı.
- Saytın adı və tipi müəyyənləşdirilir.

- Layihənin adı LusiveCar, tipi onlayn mağazadır. İstifadəçi bu söhbətdə təsdiqlədi.
- Məhsul istiqaməti BMW və Mercedes-Benz üçün premium avtomobil aksesuarlarıdır. Mənbə: “Mağaza adı yarat” söhbətində istifadəçinin təsviri.
- Loqo istiqaməti simvol və yazı, premium və müasir üslubdur. Mənbə: “Loqo istiqaməti seçimi” söhbətində istifadəçinin seçimləri.
- Əvvəlki müzakirələrdə ABŞ və Avropa bazarları, eləcə də Shopify, Instagram və Facebook qeyd olunub. Cari saytın ilk satış bazarı, dilləri və sifariş axını dəqiqləşdirilir.

### Təsdiqlənmiş satış qərarları

- Başlanğıc bazarları ABŞ və Avropadır. Satış hər iki bazarda eyni vaxtda başlayacaq.
- Sayt ingilis və alman dillərində olacaq.
- Müştəri sifarişi və ödənişi birbaşa saytda tamamlayacaq.

### İlkin dizayn təklifi

- Menyu sırası: Home, Shop (BMW, Mercedes-Benz, All Products), About, Contact. Dil seçimi və səbət yuxarı hissədə görünür.
- Mobil menyu əsas bölmələri saxlayır. Aşağı hissədə çatdırılma, qaytarma və əlaqə keçidləri nəzərdə tutulur.
- Əsas axın məhsul kataloqu, məhsul səhifəsi, səbət, sifariş forması, ödəniş və təsdiq səhifəsidir. İlkin önizləmədə ödəniş simulyasiya edilir.
- Kataloqda avtomobil markası, modeli, buraxılış ili və məhsul kateqoriyası üzrə filtrlər təklif olunur.
- Premium və müasir vizual istiqamət üçün qara fon, gümüşü detallar və açıq mətn təklif olunur. Menyu, filtrlər və rəng palitrası müzakirə mərhələsindədir.

### Dizayn planı design-1

- İstifadəçi marka, model, buraxılış ili və məhsul kateqoriyası üzrə filtrləri təsdiqlədi və vizual seçimləri həvalə etdi.
- Menyu: Shop, BMW, Mercedes-Benz, About. Baş səhifə loqodan açılır. Əlaqə, çatdırılma və qaytarma keçidləri aşağı hissədədir. Dil seçimi və səbət yuxarıdadır.
- Qrafit fon, açıq mətn, gümüşü detallar və əsas düymələrdə Aqua Splash vurğusu. Avtomobil və məhsul fotoşəkilləri, mobil və masaüstü görünüşlər.
- Əsas ssenari: marka, model və ili seçmək, uyğun məhsulları filtrləmək, məhsul səhifəsində uyğunluğu görmək, səbəti yeniləmək və nümunə sifarişi tamamlamaq. Dil dəyişərkən səbət qorunur.
- İlkin önizləmədə kataloq və checkout məlumatları nümunədir. Qiymət formatı dilə deyil, demo bazar seçiminə əsaslanır. ABŞ üçün USD, Avropa üçün EUR nümunəsi istifadə olunur.
- Texnologiya seçimi: Next.js App Router, TypeScript, CSS Modules və tərcümələr üçün EN/DE lüğətləri. Next.js məhsul səhifələrinin serverdə hazırlanmasına və sonrakı server inteqrasiyalarına imkan verir. Vite yüngül prototip seçimidir və həmin server funksiyaları üçün əlavə quruluş tələb edir.
- Kataloq interfeysi əvvəlcə nümunə məlumat modulundan oxuyacaq. Sonrakı mərhələdə Supabase məlumat mənbəyi və admin girişi, Vercel isə hostinq üçün nəzərdə tutulur. Real ödəniş provayderi inteqrasiya mərhələsində seçiləcək.

### İşlək önizləmə frontend-1

- Mağaza yerli serverdə http://127.0.0.1:3000 ünvanında açılır. Sifariş və qiymətlər nümunədir və ödəniş alınmır.
- Mağazanın ortaq görünüşü vahid qlobal CSS faylı ilə quruldu. Loqo üçün müvəqqəti LusiveCar monoqramı istifadə edildi.
- Əlaqə, çatdırılma və qaytarma səhifələrində işə salınmadan əvvəl tamamlanacaq nümunə mətnlər var. Ödəniş provayderi və dəqiq çatdırılma ölkələri kommersiya mərhələsində müəyyənləşdiriləcək.
- Layihənin raster materialları Daxili ImageGen ilə yaradılıb və public/images qovluğunda saxlanılır. Kolleksiya və məhsul şəkilləri kontakt vərəqlərindən ayrı fayllara kəsilib.

#### ImageGen icra mətnləri

- hero — Wide 2:1 photorealistic hero for LusiveCar auto accessories ecommerce, dark glossy graphite German performance coupe facing the camera three-quarter angle on the right half, premium underground concrete garage, cool white LED headlights and subtle muted Aqua Splash lighting, realistic reflections, left 45% near black negative space for HTML title overlay, no lettering no emblems no number plate, high-end automotive editorial photography, strong purposeful composition.
- catalog — Photoreal studio product photography contact sheet, exact 2x2 four equal rectangular tiles covering entire landscape canvas with no gutters or text. Each tile is independent dark graphite background with a different centered product, all products fully contained with air: upper left two carbon fiber automotive mirror covers, upper right single wide carbon fiber low-profile trunk spoiler, lower left pair of black brushed metal automotive shift paddles, lower right a pair of black aluminum door sill strips. All elegant objects lit by soft white studio light and subtle cool teal highlight. Automotive ecommerce catalog photos, no brand, letters, watermark.
- collections — Photoreal style automotive ecommerce collection banner contact sheet, two equal side-by-side panels without gap. On the left panel is a graphite German performance coupé with angular headlights and a black kidney grille, front three-quarter from low angle in a dark concrete studio. On the right panel is a metallic silver German luxury sport coupé with a black grille and swept headlights in the same studio, viewed front three-quarter from low angle. Each car contained in its own half. No logos, no text, subtle cool highlights, horizontal canvas.

### Admin panelinin layihəsi admin-design-1

- İstifadəçi frontend-1 önizləməsini təsdiqlədi. Admin panelinin planlaşdırılmasına keçildi.
- Panel üçün təklif olunan bölmələr: ikidilli məhsullar və kateqoriyalar, avtomobil uyğunluğu, şəkillər, USD/EUR qiymətləri, stok və sifariş statusları.
- Sahib bütün idarəetmə bölmələrinə və komanda girişlərinə nəzarət edir. Komanda lazımdırsa kataloq və sifariş icazələri ayrıca verilə bilər.
- Admin girişi dəvətlə, mağazadan ayrı qorunan səhifə ilə nəzərdə tutulur. Giriş üsulu və müştəri hesabı tələbi açıqdır.

#### Admin və müştəri giriş qərarları

- İstifadəçi komanda üzvlərinə icazələr veriləcəyini, adminin e-poçt və parolla daxil olacağını, mağazanın qonaq və hesabla sifarişləri qəbul edəcəyini təsdiqlədi.
- Sahib komandanı dəvət edir və icazələri təyin edir. Kataloq icazəsi məhsullar, tərcümələr, kateqoriyalar, avtomobil uyğunluğu, şəkillər, regional qiymətlər və stok üçündür. Sifariş icazəsi sifarişlərə baxış, status və göndəriş məlumatını yeniləmək üçündür. Sahib hər iki icazəni bir şəxsə verə bilər.
- Admin və müştəri autentifikasiyası eyni xidmət üzərindən işləyə bilər. Admin girişində server imtiyazlı üzvlüyü ayrıca yoxlayır. Qeydiyyatdan keçmiş müştəri öz sifarişlərinə baxa bilər. Qonaq sifarişi hesab tələb etmədən verilir və mağazada açıq siyahıya daxil edilmir.
- Mövcud Tokio layihəsində public cədvəl və migration qeydi aşkar edilmədi. Test layihəsi seçimi gözlənilir. Yeni layihə seçilərsə, təşkilat və qiymət yaradılmadan əvvəl təsdiqlənəcək.

- İstifadəçi test mühiti seçimini həvalə etdi. Mövcud Tokio layihəsi seçildi. Yeni layihə açılmadı.

### Admin paneli admin-1

- Tokio test layihəsinə iki migration tətbiq edildi və 4 nümunə məhsul yükləndi. Test bazasının vaxt göstəricilərini Supabase migration siyahısı təsdiqlədi.
- Admin paneli üçün e-poçt və parol girişi, kataloq, kateqoriyalar, şəkil yükləmə, sifariş statusu, komanda icazələri və audit görünüşü əlavə edildi. İngilis və alman dillərində müştəri hesabı səhifələri əlavə edildi.
- Hazırda təsdiqlənmiş istifadəçi və sahib yoxdur. İstifadəçi öz hesabını təsdiqlədikdən sonra həmin hesabın sahib icazəsi bağlanacaq. Admin panelində girişdən sonrakı sınaq bundan asılıdır. Cari mağaza checkout sınaq rejimindədir, Supabase sifariş axını növbəti inteqrasiya mərhələsindədir.
- Supabase advisor mövcud public.rls_auto_enable platforma funksiyası üçün icra icazəsi xəbərdarlığı göstərdi. Bu funksiya LusiveCar migration-ları ilə yaradılmayıb. Yayım öncəsi yoxlamada nəzərdən keçirilməlidir.

- İstifadəçinin e-poçtu təsdiqlənmiş hesabına sahib, kataloq və sifariş icazələri verildi. Sahib üçün sınaq kataloq yazısı tranzaksiyada yoxlanıldı və geri qaytarıldı. Real panel girişi istifadəçi tərəfindən yoxlanacaq.

### Supabase inteqrasiyası integration-1

- İstifadəçi real admin hesabı ilə panelə daxil olduğunu təsdiqlədi. Admin funksiyalarının layihə sahibi tərəfindən yekun yoxlanması ADMIN_REVIEW mərhələsindədir.
- Public kataloq Supabase-dəki yayımlanmış məhsulları, kateqoriyaları, stokları və avtomobil uyğunluğunu oxuyur. Sınaq məhsul adı dəyişikliyi mağazada müşahidə edildi və əvvəlki ad bərpa edildi.
- Qonaq və hesabla demo sifariş dəstəyi əlavə edildi. Qiymət və stok serverdə yoxlanır. Demo sifarişlər ödəniş almır, stok ayırmır və real əlaqə/ünvan məlumatları əvəzinə test məlumatı saxlayır.
- Brauzerdə qonaq sifarişi yaradıldı və Supabase-də görünməsi təsdiqləndi. Hesab əlaqəsi, təkrar sorğu və status səlahiyyətləri geri qaytarılan SQL tranzaksiyalarında yoxlandı. Real ödəniş provayderi seçilməyib.

### Vercel önizləmə hazırlığı preview-1

- Layihə sahibi admin panelini və inteqrasiyanı təsdiqlədi. Sınaq yayımı mərhələsi açıldı.
- Yayım paketindən yerli mühit faylları, layihə qeydləri və Supabase migration qovluğu çıxarıldı. Hesab təsdiqi üçün Vercel ünvanı dəstəyi əlavə edildi.
- Vercel Preview mühiti üçün NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY və yalnız serverdə işləyən LUSIVECAR_CHECKOUT_TOKEN lazımdır. Sabit önizləmə ünvanı istifadə olunduqda NEXT_PUBLIC_SITE_URL və Supabase Auth yönləndirmə ünvanı yoxlanmalıdır.
- Vercel bağlantısı gözlənilir. Real ödəniş provayderi seçilməyib.

### Sifariş detalları orders-1

- İstifadəçi Vercel addımını sonraya saxladı. Yerli inkişaf sifariş detalları ilə davam etdi.
- Admin və müştəri hesabında sifariş nömrəsi, məhsul sətirləri, miqdar və qiymətlər göstərilir. Müştəri statusu ingilis və alman dillərində görə bilir. Admin çatdırılma ölkəsini görür.
- Sifariş təsdiqində sifariş nömrəsi göstərilir. Sifariş yekunlaşarkən eyni brauzerin digər tablarında səbətə əlavə edilən məhsullar saxlanılır.
- Admin panelində mövcud demo sifariş canlı yerli sessiyada görüldü. Real ödəniş seçimi üçün satıcının qeydiyyat ölkəsi, provayderin USD/EUR dəstəyi və hesab şərtləri dəqiqləşdiriləcək.

### Ödəniş provayderinin seçimi

- İstifadəçi satıcının qeydiyyat ölkəsini İngiltərə kimi bildirdi. Ödəniş hesabı üçün ölkə Birləşmiş Krallıqdır.
- Mövcud Next.js və Supabase mağazası üçün Stripe Embedded Checkout seçildi. ABŞ üçün USD və Avropa üçün EUR qiymətləri serverdən oxunacaq. Müştərinin ödədiyi valyuta ilə vəsaitin köçürüldüyü bank hesabının valyutası ayrı konfiqurasiya olunur.
- Test mühitində uğurlu və rədd edilən ödəniş, geri qayıtma, təkrar webhook, məbləğ və valyuta uyğunluğu yoxlanılacaq. Yalnız Stripe təsdiqli ödəniş sifarişin ödənilmiş sayılmasına səbəb olacaq.
- Stripe test hesabının bağlantısı gözlənilir. Vercel önizləməsi təxirə salınıb.

### Stripe test kodu stripe-sandbox-1

- Stripe əlavəsi olmadan birbaşa Stripe SDK ilə yerli sandbox inteqrasiyası yazıldı. Checkout forması test açarları olduqda görünür. Canlı açarlar və Vercel mühiti bu sınaq axınını aktivləşdirmir.
- App Stripe sessiyasını bazadakı sifariş qiymətlərindən yaradır. Təsdiqdə sessiya, sifariş, məbləğ və valyuta tutuşdurulur. Təkrar təsdiq idempotentdir. Stripe testi real çatdırılma statusunu dəyişmir və stok ayırmır.
- Yerli test açarları üçün STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY və imzalı webhook yoxlaması üçün STRIPE_WEBHOOK_SECRET istifadə olunur. Onların dəyərləri repoya daxil edilməməlidir.
- Avtomatik icazə yoxlaması nümunə e-poçtla xarici Stripe sandbox yaratmağı rədd etdi. Real Stripe sessiyası yaradılmayıb və ödəniş brauzerdə sonadək sınanmayıb. Vercel təxirə salınıb.

### Admin paneli təkmilləşdirməsi admin-operations-1

- İstifadəçi Stripe test mühiti və yayımla bağlı addımları sona saxladı.
- Admin sifarişləri nömrə və ya tam e-poçt üzrə axtara, status filtri ilə daralda və 20-lik səhifələrlə gəzə bilər. Sifariş statusunu yeniləyəndə cari axtarış saxlanır.
- Məhsul və avtomobil uyğunluğu bir tranzaksiyada yenilənir. Köhnə məhsul forması yeni redaktəni əvəz edə bilmir və istifadəçiyə xəbərdarlıq göstərilir.

### Parol bərpası account-recovery-1

- Admin girişində Azərbaycan dilində, mağaza hesablarında ingilis və alman dillərində parol bərpa formaları əlavə edildi.
- Təsdiqlənmiş Supabase PKCE bərpa sessiyası parol yeniləmə formasını açır. İmzalı icazə sessiyaya və dilə bağlanır və 10 dəqiqə qüvvədə qalır. Yerli serverdə ayrıca bərpa imza açarı konfiqurasiya edildi. Yayım zamanı LUSIVECAR_RECOVERY_SECRET ayrıca server sirri kimi təyin olunmalı və Supabase Auth yönləndirmələri yoxlanmalıdır.
- Sınaq üçün mövcud olmayan nümunə e-poçt istifadə edildi. Real hesabda məktubun çatdırılması və parolun dəyişdirilməsinin başdan sona sınağı hələ keçirilməyib.

### Çatdırılma ayarları delivery-settings-1

- Sahib üçün ABŞ və seçilmiş səkkiz Avropa ölkəsinin demo çatdırılma haqqını dəyişmək və həmin ölkələr üzrə sifarişi aktiv/deaktiv etmək imkanı əlavə olundu. Heç bir real çatdırılma tarifi təyin edilməyib. Başlanğıc demo haqları sıfırdır.
- Ölkə və tarif checkout-da göstərilir. Server aktiv ölkəni və cari haqqı yoxlayır, təsdiqlənmiş məbləği sifarişte ayrıca saxlayır. Stripe test sessiyası qoşulduqda bu məbləğ ödəniş məbləğinə daxil ediləcək.
- Avstriya üçün €12,50 müvəqqəti sınaq haqqı checkout-da yoxlanıldı və əvvəlki sıfır dəyərinə qaytarıldı. Sahib ayarlarını saxlamaq, standart demo checkout, deaktiv ölkə və köhnəlmiş tarifin rədd edilməsi yoxlanıldı.

### İkidilli mağaza məzmunu store-content-1

- Sahib Haqqımızda, Əlaqə, Çatdırılma və Qaytarma səhifələrinin ingilis və alman mətnlərini admin panelindən ayrıca yayımlaya bilir. Mövcud mətnlər Supabase-ə köçürüldü.
- Mağaza düz mətn göstərir və köhnəlmiş redaktəni saxlamır. İngilis əlaqə səhifəsi sahib sessiyasında dəyişdirildi, alman mətninin eyni qaldığı yoxlanıldı və sınaqdan sonra əvvəlki mətn bərpa olundu.
- Cari əlaqə, çatdırılma və qaytarma mətnləri başlanğıc nümunələridir. Faktiki biznes məlumatları təsdiqlənəndə paneldən dəyişdirilə bilər.

### Davam nöqtəsi catalog-search-1

- Mağaza kataloquna məhsul adı, məhsul kodu və avtomobil modeli ilə axtarış əlavə olundu. Axtarış mövcud filtrlərlə işləyir və sorğu URL-də saxlanılır.
- Build, lint və TypeScript yoxlamaları keçdi. Növbəti addım ingilis və alman dillərində brauzer sınağıdır.
- Stripe test mühiti və Vercel yayımı istifadəçinin seçimi ilə sona saxlanılır.

### Kataloq axtarışının sınağı catalog-search-2

- Chrome-da ingilis və alman dillərində məhsul adı, kodu və avtomobil modeli üzrə axtarış, mövcud filtrlər, filtrin sıfırlanması və nəticəsiz sorğu yoxlanıldı. Səhifə yenilənəndə və dil dəyişəndə sorğu və filtrlər URL-də saxlanılır.
- 320 piksel enində mağaza başlığının üfüqi daşması aradan qaldırıldı. 320 və 390 piksel enində hər iki dildə toxunma ilə axtarış yoxlanıldı. Tək nəticə üçün Product və Produkt etiketləri göstərilir.
- Build, lint və TypeScript yoxlamaları keçdi.

### Müvəqqəti mağaza mətnləri store-content-preview-1

- İstifadəçinin göstərişi ilə Əlaqə, Çatdırılma və Qaytarma səhifələri üçün müvəqqəti ingilis və alman mətnləri Supabase test bazasında yerləşdirildi. Faktiki e-poçt, çatdırılma ölkələri, tariflər, müddətlər və qaytarma şərtləri istifadəçi məlumat verdikdə yenilənəcək.
- Altı mətn mağazada yoxlanıldı. Mobil görünüşdə dil və bazar dəyişikliyi, USD/EUR qiymətləri və checkout-dan hesaba giriş keçidi işləyir. Qonaq demo sifarişi uğurla tamamlandı.

### Səbətdə məhsul mövcudluğu cart-availability-1

- Səbət cari stokdan artıq miqdarı göstərir və artıq satışda olmayan məhsulların çıxarılmasına imkan verir. Problemlər aradan qalxana qədər sifariş düyməsi deaktivdir. Server stok sorğusunu rədd etdikdə səhifə cari kataloqu yenidən oxuyur.
- Hər iki dildə 320 piksel enində stokdan artıq miqdar, satışda olmayan məhsul, səbətin düzəldilməsi və sifarişin yenidən mümkün olması yoxlanıldı. Qonaq demo sifarişi də keçdi.

### Demo sifariş təsdiqi demo-order-confirmation-1

- Uğurlu demo sifarişi öz təsdiq səhifəsini açır. Səhifə imzalı qısa sifariş nömrəsini göstərir. Səhifə yenilənəndə və dil dəyişəndə nömrə saxlanılır.
- Qonaq sifarişi ilə yoxlanıldı. Təsdiqə təkrar baxış sifariş göndərmir. Etibarsız və çatışmayan təsdiq kodları səhifəni açmır.

### Qonaq demo sifarişinin təkrar cəhdi guest-checkout-retry-1

- Qonaq demo sifarişinin sorğu identifikatoru brauzer tabında təsdiq alınana qədər saxlanılır. Müştəri səhifəni yeniləyib eyni sifarişi göndərəndə server əvvəlki identifikatoru istifadə edir. Təsdiqdən sonra başlayan yeni sifariş yeni identifikator alır.
- Chrome sınağında ilk cavab server sifarişi saxladıqdan sonra dayandırıldı. Yeniləmədən sonrakı cəhd eyni sifariş nömrəsini qaytardı. Növbəti yeni sifarişin nömrəsi fərqli idi.

### Sifariş təkrarında dil dəyişikliyi guest-checkout-retry-2

- Təsdiq cavabı itəndən sonra dili dəyişmək qonaq sifarişinin sorğu identifikatorunu artıq yeniləmir. Əvvəlki versiyada saxlanmış cəhdlər də oxunur. Cavab alınmadıqda mətn sifarişin təsdiqlənə bilmədiyini bildirir.
- Chrome-da ingilis dilində sifarişin cavabı dayandırıldı və alman dilində təkrar cəhd eyni nömrəni qaytardı. Səhifə yeniləməsi, səbət və təsdiq sınaqları da keçdi.

### Hesabdan sifarişə qayıdış account-checkout-return-1

- Hesab səhifəsində dil dəyişəndə sifarişə qayıdış keçidi və qeydiyyat seçimi saxlanılır. Sifarişdən başlayan parol bərpası və hesab təsdiqi uğursuz olduqda da giriş səhifəsi sifarişə qayıdış keçidini saxlayır.
- Chrome-da 320 piksel enində qeydiyyat, dil dəyişikliyi, bərpa formasının yoxlanması və məhsul səbətdə qalmaqla sifarişə qayıdış sınaqdan keçirildi. Etibarsız təsdiq keçidi və admin bərpa yönləndirməsi yoxlanıldı. Real bərpa e-poçtu və parol dəyişikliyi ayrıca sınaq tələb edir.

### Çatdırılma ölkəsinin saxlanması checkout-delivery-country-1

- Müştərinin çatdırılma ölkəsi ABŞ və Avropa bazarları üçün eyni brauzerdə ayrıca saxlanılır. Dil dəyişəndə, səhifə yenilənəndə və hesab səhifəsindən sifarişə qayıdanda seçim bərpa olunur.
- Saxlanmış ölkə siyahıdan çıxarılıbsa, forma yeni ölkə seçilməsini tələb edir. Mobil brauzerdə bu hal, bazar dəyişikliyi və demo sifariş sınaqdan keçirildi.

### Tablar arasında səbət dəyişiklikləri cart-tab-sync-1

- Bir tabda çatdırılma ölkəsi seçildikdə başqa tabda səbətə əlavə edilmiş məhsulun itməsi aradan qaldırıldı. Dəyişiklik ən son saxlanmış səbətə tətbiq olunur. Web Locks dəstəyi olan brauzerlər paralel yazıları növbələyir.
- Gecikmiş yaddaş bildirişi ilə səhv Chrome-da təkrarlandı. Düzəlişdən sonra iki tabda paralel məhsul əlavələri və çatdırılma seçimi qorundu. Demo sifariş və təsdiq sınağı keçdi.

### Məhsul kodu və uyğunluq keçidləri product-fitment-links-1

- Məhsul səhifəsi kataloq axtarışında istifadə edilən məhsul kodunu göstərir. Uyğunluq siyahısında model keçidini seçəndə marka və model üzrə süzülmüş kataloq açılır. Məhsula uyğun buraxılış illəri siyahıda görünür.
- İngilis və alman dillərində mobil brauzerdə kodla məhsul tapmaq, model üzrə keçidi açmaq və naviqasiya boyunca səbəti qorumaq yoxlanıldı.

### Kataloq sıralaması catalog-sort-1

- Kataloqda seçilmiş bazarın qiyməti üzrə artan və azalan sıralama, səhifənin dilində məhsul adı üzrə A–Z sıralaması əlavə edildi. Seçim URL-də saxlanılır, axtarış və filtrlərlə birlikdə işləyir.
- Chrome-da hər iki dildə 320 piksel enində sıralama, USD/EUR bazarları, səhifənin yenilənməsi, dil dəyişikliyi və sıralamanı qorumaqla filtrlərin sıfırlanması yoxlanıldı.

### Kataloq stok filtri catalog-stock-filter-1

- Kataloqa yalnız stokda olan məhsulları göstərən filtr əlavə edildi. Stoku sıfır olan məhsullar filtrlənməmiş kataloqda işarələnir. Filtr axtarış və sıralama ilə birlikdə işləyir, dil dəyişəndə saxlanılır və digər filtrlərlə birlikdə sıfırlanır.
- Sıfır stok ayrıca yerli sınaq kataloqunda yoxlanıldı. Mövcud Supabase kataloqunda axtarış və sıralama sınaqları yenidən keçdi.

### Kataloq nasazlığında mağaza səhifələri store-catalog-isolation-1

- Haqqımızda, Əlaqə, Çatdırılma, Qaytarma və etibarlı demo sifariş təsdiqi məhsul kataloqunu soruşmadan açılır. Məlumat səhifələri öz məzmun mənbəyindən oxunur.
- Chrome-da yalnız məhsul kataloqu sorğuları nasaz olduqda bu səhifələrin hər iki dildə açılması yoxlanıldı. Mövcud kataloqla demo sifariş və mağaza sınağı keçdi.

### Kataloq nasazlığından sonra təkrar cəhd catalog-error-retry-1

- Xəta səhifəsi yenidən cəhddə serverdən təzə məlumat istəyir. Kataloq açıldıqda URL-dəki filtrlər və sıralama saxlanılır. Xəta səhifəsindən Əlaqə bölməsinə keçmək olur.
- Yerli sınaqda kataloq sorğusu əvvəlcə uğursuz oldu, sonra bərpa edildi. Chrome-da ingilis və alman dillərində əlaqə keçidi və filtrli kataloqa qayıdış yoxlanıldı.

### Mağazanın 404 səhifəsi store-not-found-1

- Köhnə məhsul və etibarsız təsdiq keçidləri ingilis və alman dillərində xüsusi 404 səhifəsi açır. Müştəri həmin dildə mağazaya və Əlaqə bölməsinə keçə bilir.
- HTTP 404 statusu, mobil görünüş və keçidlər Chrome-da yoxlanıldı. Xüsusi görünüş brauzerdə JavaScript tələb edir.

### JavaScript-siz mağaza naviqasiyası store-noscript-navigation-1

- JavaScript söndürüləndə normal mağaza səhifələri kataloq və Əlaqə keçidlərini göstərir. Səbət və sifariş forması üçün JavaScript tələb olunduğu bildirilir.
- 320 piksel enində JavaScript söndürülmüş Chrome-da hər iki dildə ana səhifədən kataloqa və Əlaqəyə keçidlər yoxlanıldı. Fərdi 404 görünüşü üçün JavaScript hələ tələb olunur. HTTP 404 statusu saxlanılır.

### İki tabdan eyni qonaq sifarişi guest-checkout-tab-sync-1

- Qonaq demo sifarişləri Web Locks dəstəyi olan brauzerlərdə eyni səbəti paylaşan tablar arasında növbələnir. Təsdiq gözlənilən sifarişin identifikatoru tablar arasında paylaşılır. Gözləyən tab sifarişdən əvvəl son səbəti yoxlayır.
- Chrome-da iki tabdan eyni səbəti göndərmək sınaqdan keçirildi. İlk cavab çatanda ikinci sifariş sorğusu göndərilmədi. İlk cavab itəndə ikinci tab eyni sifariş təsdiqini aldı. Səhifə yenilənməsi və dil dəyişikliyi üzrə əvvəlki sınaqlar da keçdi.

### Məhsuldan filtrli kataloqa qayıdış catalog-return-filters-1

- Kataloqdan məhsul açıldıqda mağazaya qayıtmaq üçün cari axtarış, filtrlər və sıralama saxlanılır. Kataloq keçidi mağazanın öz dil marşrutundan qurulur. Birbaşa məhsul keçidi marka kataloquna qayıdır.
- 320 piksel enində ingilis və alman dillərində filtrlərin yeniləmə və dil dəyişikliyindən sonra qalması və səbətin qorunması yoxlanıldı.
