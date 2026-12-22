import type { LocaleCode } from '@/lib/locales';

export type ContactFormValues = {
  name: string;
  phone: string;
  email: string;
  company: string;
  consultationTopic: string;
  notes: string;
};

export const INITIAL_CONTACT_FORM: ContactFormValues = {
  name: '',
  phone: '',
  email: '',
  company: '',
  consultationTopic: '',
  notes: ''
};

export const CONTACT_OPTIONS = {
  consultationTopic: ['私有化部署', 'SaaS 版', '渠道合作', '其他']
} as const;

type ContactCopy = {
  title: string;
  subtitle: string;
  offerHook: string;
  eyebrow: string;
  close: string;
  back: string;
  required: string;
  optional: string;
  fields: Record<keyof ContactFormValues, string>;
  placeholders: Partial<Record<keyof ContactFormValues, string>>;
  options: Record<string, string>;
  submit: string;
  submitting: string;
  privacyPrefix: string;
  privacyLinkText: string;
  privacySuffix: string;
  openSourcePrefix: string;
  openSourceDocsLinkText: string;
  openSourceConnector: string;
  openSourceCommunityLinkText: string;
  openSourceSuffix: string;
  successTitle: string;
  successBody: string;
  returnHome: string;
  submitAnother: string;
  configErrorTitle: string;
  configErrorBody: string;
  previewNotice: string;
  visitorError: string;
  genericError: string;
  rateLimitError: string;
  phoneError: string;
  emailError: string;
  requiredError: string;
  validation: {
    requiredText: string;
    requiredChoice: string;
  };
};

const zh: ContactCopy = {
  title: '联系我们',
  subtitle:
    '有任何问题，可拨打 4006992336。表单提交后，我们会尽快给您答复，结合知识库、工作流与智能体能力，为你提供一份可落地的专属方案。',
  offerHook: '免费申请 POC 与 1v1 方案评估',
  eyebrow: '企业服务',
  close: '关闭',
  back: '返回',
  required: '必填',
  optional: '选填',
  fields: {
    name: '姓名',
    phone: '联系电话',
    email: '邮箱',
    company: '公司名称',
    consultationTopic: '想咨询的内容',
    notes: '留言内容'
  },
  placeholders: {
    name: '请输入姓名',
    phone: '请输入手机号或电话号码',
    email: '请输入常用邮箱',
    company: '请输入公司名称',
    notes: '可补充业务场景或方便联系的时间，不填也可直接提交'
  },
  options: {},
  submit: '提交咨询',
  submitting: '正在提交',
  privacyPrefix: '提交即表示您同意 FastGPT',
  privacyLinkText: '《隐私政策》',
  privacySuffix: '',
  openSourcePrefix: '开源版部署或个人使用问题？请前往',
  openSourceDocsLinkText: '文档中心',
  openSourceConnector: '或 ',
  openSourceCommunityLinkText: 'GitHub 开源社群',
  openSourceSuffix: '获取支持',
  successTitle: '咨询已提交',
  successBody: '我们已收到您的信息，商务团队会尽快与您联系。',
  returnHome: '返回首页',
  submitAnother: '再提交一份',
  configErrorTitle: '商务咨询暂不可用',
  configErrorBody: 'CRM 服务尚未配置，请联系网站管理员。',
  previewNotice: '当前为预览环境，表单不会提交真实线索。',
  visitorError: '无法获取 CRM 访客标识，请允许浏览器使用本地存储后重试。',
  genericError: '提交失败，请稍后重试。',
  rateLimitError: '提交过于频繁，请稍后再试。',
  phoneError: '请输入有效的手机号或电话号码。',
  emailError: '请输入有效的邮箱地址。',
  requiredError: '请完整填写必填项。',
  validation: {
    requiredText: '请输入{field}',
    requiredChoice: '请选择{field}'
  }
};

const en: ContactCopy = {
  title: 'Contact Us',
  subtitle:
    'Have questions? Call 4006992336. Once you submit the form, we will get back to you promptly and combine knowledge base, workflow, and agent capabilities into an actionable, tailored plan.',
  offerHook: 'Apply for a free POC & 1-on-1 solution review',
  eyebrow: 'Enterprise services',
  close: 'Close',
  back: 'Back',
  required: 'Required',
  optional: 'Optional',
  fields: {
    name: 'Name',
    phone: 'Phone number',
    email: 'Email',
    company: 'Company',
    consultationTopic: 'What would you like to discuss?',
    notes: 'Message'
  },
  placeholders: {
    name: 'Your name',
    phone: 'Your phone number',
    email: 'Your email',
    company: 'Company name',
    notes: 'Share your use case or preferred time to connect, or submit directly'
  },
  options: {
    私有化部署: 'Private deployment',
    'SaaS 版': 'SaaS edition',
    渠道合作: 'Channel partnership',
    其他: 'Other'
  },
  submit: 'Send inquiry',
  submitting: 'Sending',
  privacyPrefix: "By submitting, you agree to FastGPT's ",
  privacyLinkText: 'Privacy Policy',
  privacySuffix: '.',
  openSourcePrefix: 'Open-source setup or personal support? Visit our ',
  openSourceDocsLinkText: 'Documentation',
  openSourceConnector: ' or ',
  openSourceCommunityLinkText: 'GitHub Community',
  openSourceSuffix: '.',
  successTitle: 'Inquiry sent',
  successBody: 'We have received your information. Our sales team will contact you shortly.',
  returnHome: 'Back home',
  submitAnother: 'Send another inquiry',
  configErrorTitle: 'Sales inquiries are unavailable',
  configErrorBody:
    'The CRM service has not been configured. Please contact the site administrator.',
  previewNotice: 'This is a preview environment. Form submissions are disabled.',
  visitorError:
    'We could not create your CRM visitor ID. Allow local browser storage and try again.',
  genericError: 'Your inquiry could not be sent. Please try again later.',
  rateLimitError: 'Too many submissions. Please try again later.',
  phoneError: 'Enter a valid phone number.',
  emailError: 'Enter a valid email address.',
  requiredError: 'Complete all required fields.',
  validation: {
    requiredText: 'Enter {field}',
    requiredChoice: 'Select {field}'
  }
};

const zhHant: ContactCopy = {
  ...zh,
  title: '聯絡我們',
  subtitle:
    '有任何問題，可撥打 4006992336。表單提交後，我們會盡快給您答覆，結合知識庫、工作流與智能體能力，為你提供一份可落地的專屬方案。',
  offerHook: '免費申請 POC 與 1v1 方案評估',
  eyebrow: '企業服務',
  close: '關閉',
  back: '返回',
  required: '必填',
  optional: '選填',
  fields: {
    name: '姓名',
    phone: '聯絡電話',
    email: '電子郵件',
    company: '公司名稱',
    consultationTopic: '想諮詢的內容',
    notes: '留言內容'
  },
  placeholders: {
    name: '請輸入姓名',
    phone: '請輸入手機號碼或電話號碼',
    email: '請輸入常用電子郵件',
    company: '請輸入公司名稱',
    notes: '可補充業務情境或方便聯絡的時間，不填也可直接提交'
  },
  options: {
    私有化部署: '私有化部署',
    'SaaS 版': 'SaaS 版',
    渠道合作: '通路合作',
    其他: '其他'
  },
  submit: '提交諮詢',
  submitting: '正在提交',
  privacyPrefix: '提交即表示您同意 FastGPT',
  privacyLinkText: '《隱私政策》',
  privacySuffix: '',
  openSourcePrefix: '開源版部署或個人使用問題？請前往',
  openSourceDocsLinkText: '文檔中心',
  openSourceConnector: '或 ',
  openSourceCommunityLinkText: 'GitHub 開源社群',
  openSourceSuffix: '取得支援',
  successTitle: '諮詢已提交',
  successBody: '我們已收到您的資訊，商務團隊會盡快與您聯絡。',
  returnHome: '返回首頁',
  submitAnother: '再提交一份',
  configErrorTitle: '商務諮詢暫不可用',
  configErrorBody: 'CRM 服務尚未配置，請聯絡網站管理員。',
  previewNotice: '目前為預覽環境，表單不會提交真實線索。',
  visitorError: '無法取得 CRM 訪客識別碼，請允許瀏覽器使用本機儲存後重試。',
  genericError: '提交失敗，請稍後重試。',
  rateLimitError: '提交過於頻繁，請稍後再試。',
  phoneError: '請輸入有效的手機號碼或電話號碼。',
  emailError: '請輸入有效的電子郵件地址。',
  requiredError: '請完整填寫必填項目。',
  validation: {
    requiredText: '請輸入{field}',
    requiredChoice: '請選擇{field}'
  }
};

const ja: ContactCopy = {
  title: 'お問い合わせ',
  subtitle:
    'ご不明な点がございましたら、4006992336 までお電話ください。フォーム送信後、速やかにご返信し、ナレッジベース、ワークフロー、エージェント機能を組み合わせた実現可能な専用プランをご提案します。',
  offerHook: '無料 POC と 1対1 ソリューション評価を申し込む',
  eyebrow: 'エンタープライズサービス',
  close: '閉じる',
  back: '戻る',
  required: '必須',
  optional: '任意',
  fields: {
    name: 'お名前',
    phone: '電話番号',
    email: 'メールアドレス',
    company: '会社名',
    consultationTopic: 'お問い合わせ内容',
    notes: 'メッセージ'
  },
  placeholders: {
    name: 'お名前を入力してください',
    phone: '電話番号を入力してください',
    email: 'メールアドレスを入力してください',
    company: '会社名を入力してください',
    notes: '利用シーンやご連絡しやすい時間帯をご記入いただけます（未入力でも送信可能）'
  },
  options: {
    私有化部署: 'オンプレミス導入',
    'SaaS 版': 'SaaS版',
    渠道合作: 'チャネル提携',
    其他: 'その他'
  },
  submit: '相談を送信',
  submitting: '送信中',
  privacyPrefix: '送信することで、FastGPT の',
  privacyLinkText: 'プライバシーポリシー',
  privacySuffix: 'に同意したものとみなされます。',
  openSourcePrefix: 'オープンソース版の導入や個人利用のご質問は',
  openSourceDocsLinkText: 'ドキュメント',
  openSourceConnector: 'または',
  openSourceCommunityLinkText: 'GitHub コミュニティ',
  openSourceSuffix: 'をご利用ください。',
  successTitle: '相談を送信しました',
  successBody: 'お問い合わせを受け付けました。ビジネスチームが速やかにご連絡いたします。',
  returnHome: 'ホームに戻る',
  submitAnother: 'もう一件送信する',
  configErrorTitle: 'ビジネス相談は現在利用できません',
  configErrorBody: 'CRM サービスが設定されていません。サイト管理者にお問い合わせください。',
  previewNotice: '現在はプレビュー環境のため、フォームから実際のリードは送信されません。',
  visitorError:
    'CRM の訪問者 ID を取得できませんでした。ブラウザのローカルストレージを許可してから再試行してください。',
  genericError: '送信に失敗しました。しばらくしてから再試行してください。',
  rateLimitError: '送信が頻繁すぎます。しばらくしてからもう一度お試しください。',
  phoneError: '有効な電話番号を入力してください。',
  emailError: '有効なメールアドレスを入力してください。',
  requiredError: '必須項目をすべて入力してください。',
  validation: {
    requiredText: '{field}を入力してください',
    requiredChoice: '{field}を選択してください'
  }
};

const ar: ContactCopy = {
  title: 'تواصل معنا',
  subtitle:
    'هل لديك أي أسئلة؟ يمكنك الاتصال على 4006992336. بعد إرسال النموذج، سنرد عليك في أقرب وقت ونجمع بين قاعدة المعرفة وسير العمل وقدرات الوكيل في خطة مخصصة وقابلة للتنفيذ.',
  offerHook: 'قدّم طلبًا لتجربة POC مجانية وتقييم حلول فردي (1 على 1)',
  eyebrow: 'خدمات المؤسسات',
  close: 'إغلاق',
  back: 'رجوع',
  required: 'مطلوب',
  optional: 'اختياري',
  fields: {
    name: 'الاسم',
    phone: 'رقم الهاتف',
    email: 'البريد الإلكتروني',
    company: 'اسم الشركة',
    consultationTopic: 'موضوع الاستشارة',
    notes: 'رسالتك'
  },
  placeholders: {
    name: 'أدخل اسمك',
    phone: 'أدخل رقم الهاتف',
    email: 'أدخل البريد الإلكتروني',
    company: 'أدخل اسم الشركة',
    notes: 'يمكنك مشاركة سيناريو الاستخدام أو الوقت المناسب للتواصل، أو الإرسال مباشرة'
  },
  options: {
    私有化部署: 'نشر خاص',
    'SaaS 版': 'إصدار SaaS',
    渠道合作: 'شراكة قنوات',
    其他: 'أخرى'
  },
  submit: 'إرسال الاستشارة',
  submitting: 'جارٍ الإرسال',
  privacyPrefix: 'بإرسال النموذج، فإنك توافق على ',
  privacyLinkText: 'سياسة الخصوصية',
  privacySuffix: ' لـ FastGPT.',
  openSourcePrefix: 'هل لديك سؤال حول النشر مفتوح المصدر أو الاستخدام الشخصي؟ تفضل بزيارة ',
  openSourceDocsLinkText: 'مركز التوثيق',
  openSourceConnector: ' أو ',
  openSourceCommunityLinkText: 'مجتمع GitHub',
  openSourceSuffix: '.',
  successTitle: 'تم إرسال الاستشارة',
  successBody: 'لقد استلمنا معلوماتك، وسيتواصل معك فريق الأعمال في أقرب وقت.',
  returnHome: 'العودة إلى الصفحة الرئيسية',
  submitAnother: 'إرسال استشارة أخرى',
  configErrorTitle: 'الاستشارة التجارية غير متاحة حالياً',
  configErrorBody: 'خدمة CRM غير مهيأة بعد، يرجى التواصل مع مسؤول الموقع.',
  previewNotice: 'أنت الآن في بيئة معاينة، ولن يتم إرسال بيانات حقيقية من النموذج.',
  visitorError:
    'تعذّر الحصول على معرّف زائر CRM، يرجى السماح للمتصفح باستخدام التخزين المحلي ثم إعادة المحاولة.',
  genericError: 'فشل الإرسال، يرجى المحاولة لاحقاً.',
  rateLimitError: 'إرسال متكرر جداً، يرجى المحاولة لاحقاً.',
  phoneError: 'يرجى إدخال رقم هاتف صالح.',
  emailError: 'يرجى إدخال بريد إلكتروني صالح.',
  requiredError: 'يرجى ملء جميع الحقول المطلوبة.',
  validation: {
    requiredText: 'يرجى إدخال {field}',
    requiredChoice: 'يرجى اختيار {field}'
  }
};

const vi: ContactCopy = {
  title: 'Liên hệ chúng tôi',
  subtitle:
    'Nếu có bất kỳ câu hỏi nào, vui lòng gọi 4006992336. Sau khi gửi biểu mẫu, chúng tôi sẽ phản hồi bạn sớm nhất, kết hợp knowledge base, workflow và agent để đưa ra phương án khả thi dành riêng cho bạn.',
  offerHook: 'Đăng ký POC miễn phí & đánh giá giải pháp 1-1',
  eyebrow: 'Dịch vụ doanh nghiệp',
  close: 'Đóng',
  back: 'Quay lại',
  required: 'Bắt buộc',
  optional: 'Tùy chọn',
  fields: {
    name: 'Họ và tên',
    phone: 'Số điện thoại',
    email: 'Email',
    company: 'Tên công ty',
    consultationTopic: 'Nội dung cần tư vấn',
    notes: 'Nội dung lời nhắn'
  },
  placeholders: {
    name: 'Vui lòng nhập họ và tên',
    phone: 'Vui lòng nhập số điện thoại',
    email: 'Vui lòng nhập email',
    company: 'Vui lòng nhập tên công ty',
    notes:
      'Chia sẻ bối cảnh sử dụng hoặc thời gian thuận tiện liên hệ, có thể gửi ngay mà không cần điền'
  },
  options: {
    私有化部署: 'Triển khai riêng',
    'SaaS 版': 'Bản SaaS',
    渠道合作: 'Hợp tác kênh phân phối',
    其他: 'Khác'
  },
  submit: 'Gửi yêu cầu tư vấn',
  submitting: 'Đang gửi',
  privacyPrefix: 'Bằng việc gửi biểu mẫu, bạn đồng ý với ',
  privacyLinkText: 'Chính sách quyền riêng tư',
  privacySuffix: ' của FastGPT.',
  openSourcePrefix: 'Cần hỗ trợ triển khai bản mã nguồn mở hoặc dùng cá nhân? Xem ',
  openSourceDocsLinkText: 'Tài liệu',
  openSourceConnector: ' hoặc ',
  openSourceCommunityLinkText: 'Cộng đồng GitHub',
  openSourceSuffix: '.',
  successTitle: 'Đã gửi yêu cầu tư vấn',
  successBody:
    'Chúng tôi đã nhận được thông tin của bạn, đội ngũ kinh doanh sẽ sớm liên hệ với bạn.',
  returnHome: 'Về trang chủ',
  submitAnother: 'Gửi thêm một yêu cầu khác',
  configErrorTitle: 'Tư vấn doanh nghiệp tạm thời không khả dụng',
  configErrorBody: 'Dịch vụ CRM chưa được cấu hình, vui lòng liên hệ quản trị viên trang web.',
  previewNotice: 'Đây là môi trường xem trước, biểu mẫu sẽ không gửi dữ liệu khách hàng thực.',
  visitorError:
    'Không thể lấy mã định danh khách truy cập CRM, vui lòng cho phép trình duyệt sử dụng bộ nhớ cục bộ rồi thử lại.',
  genericError: 'Gửi thất bại, vui lòng thử lại sau.',
  rateLimitError: 'Gửi quá thường xuyên, vui lòng thử lại sau.',
  phoneError: 'Vui lòng nhập số điện thoại hợp lệ.',
  emailError: 'Vui lòng nhập địa chỉ email hợp lệ.',
  requiredError: 'Vui lòng điền đầy đủ các trường bắt buộc.',
  validation: {
    requiredText: 'Vui lòng nhập {field}',
    requiredChoice: 'Vui lòng chọn {field}'
  }
};

const th: ContactCopy = {
  title: 'ติดต่อเรา',
  subtitle:
    'หากมีคำถามใดๆ สามารถโทรติดต่อ 4006992336 หลังจากส่งแบบฟอร์มแล้ว เราจะตอบกลับคุณโดยเร็วที่สุด พร้อมผสานฐานความรู้ เวิร์กโฟลว์ และความสามารถของเอเจนต์เป็นแผนเฉพาะที่นำไปใช้งานได้จริง',
  offerHook: 'สมัครขอ POC ฟรี และประเมินโซลูชันแบบ 1 ต่อ 1',
  eyebrow: 'บริการสำหรับองค์กร',
  close: 'ปิด',
  back: 'ย้อนกลับ',
  required: 'จำเป็น',
  optional: 'ไม่บังคับ',
  fields: {
    name: 'ชื่อ',
    phone: 'เบอร์โทรศัพท์',
    email: 'อีเมล',
    company: 'ชื่อบริษัท',
    consultationTopic: 'หัวข้อที่ต้องการปรึกษา',
    notes: 'ข้อความเพิ่มเติม'
  },
  placeholders: {
    name: 'กรุณากรอกชื่อ',
    phone: 'กรุณากรอกเบอร์โทรศัพท์',
    email: 'กรุณากรอกอีเมล',
    company: 'กรุณากรอกชื่อบริษัท',
    notes: 'ระบุกรณีการใช้งานหรือเวลาที่สะดวกให้ติดต่อ หรือส่งได้ทันทีโดยไม่ต้องกรอก'
  },
  options: {
    私有化部署: 'การติดตั้งแบบส่วนตัว',
    'SaaS 版': 'รุ่น SaaS',
    渠道合作: 'ความร่วมมือผ่านช่องทาง',
    其他: 'อื่นๆ'
  },
  submit: 'ส่งคำปรึกษา',
  submitting: 'กำลังส่ง',
  privacyPrefix: 'การส่งแบบฟอร์มถือว่าคุณยอมรับ',
  privacyLinkText: 'นโยบายความเป็นส่วนตัว',
  privacySuffix: 'ของ FastGPT',
  openSourcePrefix: 'มีคำถามเกี่ยวกับการติดตั้งเวอร์ชันโอเพนซอร์สหรือการใช้งานส่วนตัว? ดูที่',
  openSourceDocsLinkText: 'ศูนย์เอกสาร',
  openSourceConnector: ' หรือ ',
  openSourceCommunityLinkText: 'ชุมชน GitHub',
  openSourceSuffix: '',
  successTitle: 'ส่งคำปรึกษาแล้ว',
  successBody: 'เราได้รับข้อมูลของคุณแล้ว ทีมธุรกิจจะติดต่อคุณโดยเร็วที่สุด',
  returnHome: 'กลับหน้าหลัก',
  submitAnother: 'ส่งอีกครั้ง',
  configErrorTitle: 'บริการปรึกษาธุรกิจไม่พร้อมใช้งานชั่วคราว',
  configErrorBody: 'ยังไม่ได้กำหนดค่าบริการ CRM โปรดติดต่อผู้ดูแลเว็บไซต์',
  previewNotice: 'ขณะนี้อยู่ในสภาพแวดล้อมตัวอย่าง ฟอร์มจะไม่ส่งข้อมูลลูกค้าจริง',
  visitorError:
    'ไม่สามารถระบุตัวตนผู้เยี่ยมชม CRM ได้ โปรดอนุญาตให้เบราว์เซอร์ใช้ที่เก็บข้อมูลในเครื่องแล้วลองอีกครั้ง',
  genericError: 'ส่งไม่สำเร็จ โปรดลองอีกครั้งในภายหลัง',
  rateLimitError: 'ส่งบ่อยเกินไป โปรดลองอีกครั้งในภายหลัง',
  phoneError: 'กรุณากรอกเบอร์โทรศัพท์ที่ถูกต้อง',
  emailError: 'กรุณากรอกที่อยู่อีเมลที่ถูกต้อง',
  requiredError: 'กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน',
  validation: {
    requiredText: 'กรุณากรอก{field}',
    requiredChoice: 'กรุณาเลือก{field}'
  }
};

const id: ContactCopy = {
  title: 'Hubungi Kami',
  subtitle:
    'Ada pertanyaan? Hubungi 4006992336. Setelah formulir dikirim, kami akan segera membalas Anda dan memadukan knowledge base, workflow, serta kemampuan agent menjadi rencana khusus yang siap diterapkan.',
  offerHook: 'Ajukan POC gratis & evaluasi solusi 1-on-1',
  eyebrow: 'Layanan Perusahaan',
  close: 'Tutup',
  back: 'Kembali',
  required: 'Wajib diisi',
  optional: 'Opsional',
  fields: {
    name: 'Nama',
    phone: 'Nomor Telepon',
    email: 'Email',
    company: 'Nama Perusahaan',
    consultationTopic: 'Topik yang ingin dikonsultasikan',
    notes: 'Pesan'
  },
  placeholders: {
    name: 'Masukkan nama',
    phone: 'Masukkan nomor telepon',
    email: 'Masukkan alamat email',
    company: 'Masukkan nama perusahaan',
    notes: 'Bagikan skenario penggunaan atau waktu yang nyaman dihubungi, atau kirim langsung'
  },
  options: {
    私有化部署: 'Deployment privat',
    'SaaS 版': 'Edisi SaaS',
    渠道合作: 'Kemitraan channel',
    其他: 'Lainnya'
  },
  submit: 'Kirim Konsultasi',
  submitting: 'Sedang mengirim',
  privacyPrefix: 'Dengan mengirim, Anda menyetujui ',
  privacyLinkText: 'Kebijakan Privasi',
  privacySuffix: ' FastGPT.',
  openSourcePrefix: 'Pertanyaan deployment open source atau penggunaan pribadi? Kunjungi ',
  openSourceDocsLinkText: 'Dokumentasi',
  openSourceConnector: ' atau ',
  openSourceCommunityLinkText: 'Komunitas GitHub',
  openSourceSuffix: '.',
  successTitle: 'Konsultasi Terkirim',
  successBody: 'Kami telah menerima informasi Anda, tim bisnis akan segera menghubungi Anda.',
  returnHome: 'Kembali ke Beranda',
  submitAnother: 'Kirim Lagi',
  configErrorTitle: 'Konsultasi Bisnis Tidak Tersedia',
  configErrorBody: 'Layanan CRM belum dikonfigurasi, silakan hubungi administrator situs.',
  previewNotice: 'Ini adalah lingkungan pratinjau, formulir tidak akan mengirimkan prospek nyata.',
  visitorError:
    'Tidak dapat memperoleh ID pengunjung CRM, silakan izinkan browser menggunakan penyimpanan lokal lalu coba lagi.',
  genericError: 'Pengiriman gagal, silakan coba lagi nanti.',
  rateLimitError: 'Terlalu sering mengirim, silakan coba lagi nanti.',
  phoneError: 'Masukkan nomor telepon yang valid.',
  emailError: 'Masukkan alamat email yang valid.',
  requiredError: 'Silakan lengkapi semua kolom wajib diisi.',
  validation: {
    requiredText: 'Masukkan {field}',
    requiredChoice: 'Pilih {field}'
  }
};

const ms: ContactCopy = {
  title: 'Hubungi Kami',
  subtitle:
    'Ada sebarang soalan? Hubungi 4006992336. Selepas borang dihantar, kami akan membalas anda secepat mungkin dan menggabungkan pangkalan pengetahuan, aliran kerja serta keupayaan ejen menjadi pelan khusus yang boleh dilaksanakan.',
  offerHook: 'Mohon POC percuma & penilaian penyelesaian 1-ke-1',
  eyebrow: 'Perkhidmatan Perusahaan',
  close: 'Tutup',
  back: 'Kembali',
  required: 'Wajib diisi',
  optional: 'Pilihan',
  fields: {
    name: 'Nama',
    phone: 'Nombor Telefon',
    email: 'E-mel',
    company: 'Nama Syarikat',
    consultationTopic: 'Topik Perundingan',
    notes: 'Mesej'
  },
  placeholders: {
    name: 'Sila masukkan nama',
    phone: 'Sila masukkan nombor telefon',
    email: 'Sila masukkan alamat e-mel',
    company: 'Sila masukkan nama syarikat',
    notes: 'Kongsi senario penggunaan atau masa sesuai untuk dihubungi, atau hantar terus'
  },
  options: {
    私有化部署: 'Penerapan Persendirian',
    'SaaS 版': 'Edisi SaaS',
    渠道合作: 'Perkongsian Saluran',
    其他: 'Lain-lain'
  },
  submit: 'Hantar Pertanyaan',
  submitting: 'Sedang Menghantar',
  privacyPrefix: 'Dengan menghantar, anda bersetuju dengan ',
  privacyLinkText: 'Dasar Privasi',
  privacySuffix: ' FastGPT.',
  openSourcePrefix: 'Soalan pemasangan sumber terbuka atau kegunaan peribadi? Layari ',
  openSourceDocsLinkText: 'Dokumentasi',
  openSourceConnector: ' atau ',
  openSourceCommunityLinkText: 'Komuniti GitHub',
  openSourceSuffix: '.',
  successTitle: 'Pertanyaan Telah Dihantar',
  successBody:
    'Kami telah menerima maklumat anda, pasukan perniagaan akan menghubungi anda secepat mungkin.',
  returnHome: 'Kembali ke Laman Utama',
  submitAnother: 'Hantar Satu Lagi',
  configErrorTitle: 'Perundingan Perniagaan Tidak Tersedia Buat Masa Ini',
  configErrorBody: 'Perkhidmatan CRM belum dikonfigurasikan, sila hubungi pentadbir laman web.',
  previewNotice: 'Ini ialah persekitaran pratonton, borang tidak akan menghantar lead sebenar.',
  visitorError:
    'Tidak dapat mendapatkan ID pelawat CRM, sila benarkan pelayar menggunakan storan setempat dan cuba lagi.',
  genericError: 'Penghantaran gagal, sila cuba lagi kemudian.',
  rateLimitError: 'Terlalu kerap menghantar, sila cuba lagi kemudian.',
  phoneError: 'Sila masukkan nombor telefon yang sah.',
  emailError: 'Sila masukkan alamat e-mel yang sah.',
  requiredError: 'Sila lengkapkan semua medan wajib.',
  validation: {
    requiredText: 'Sila masukkan {field}',
    requiredChoice: 'Sila pilih {field}'
  }
};

const contactCopy: Partial<Record<LocaleCode, ContactCopy>> = {
  zh,
  'zh-hant': zhHant,
  en,
  ja,
  ar,
  vi,
  th,
  id,
  ms
};

export function getContactCopy(locale: string): ContactCopy {
  return contactCopy[locale as LocaleCode] || en;
}

export function getContactOptionLabel(copy: ContactCopy, value: string): string {
  return copy.options[value] || value;
}

export type ContactExperienceCopy = {
  nav: {
    home: string;
    sales: string;
  };
  hero: {
    title: string;
    body: string;
    primaryAction: string;
    secondaryAction: string;
  };
  services: {
    title: string;
    body: string;
    items: Array<{ key: string; title: string; body: string }>;
  };
  cases: {
    title: string;
    body: string;
    previous: string;
    next: string;
    items: Array<{
      key: string;
      title: string;
      metrics: Array<{ value: string; label: string }>;
    }>;
  };
  customers: {
    title: string;
    body: string;
  };
  action: {
    title: string;
    body: string;
    form: string;
    email: string;
  };
  footer: {
    home: string;
    docs: string;
    github: string;
    copyright: string;
  };
};

const zhExperience: ContactExperienceCopy = {
  nav: { home: '返回首页', sales: '商务咨询' },
  hero: {
    title: '把复杂的 AI 落地\n交给真正懂业务的团队',
    body: '从需求诊断、架构设计到 POC 验证与生产交付，让每一步都围绕真实业务价值推进。',
    primaryAction: '开始咨询',
    secondaryAction: '了解 FastGPT'
  },
  services: {
    title: '从咨询到交付，全程有人负责',
    body: '成熟的方法、可验证的路径，以及陪伴项目走进生产环境的专业团队。',
    items: [
      { key: 'community', title: '开源生态支持', body: '社区模板文档齐备，助力团队快速上手。' },
      { key: 'consult', title: '专家咨询支持', body: '1v1 诊断痛点，完成架构咨询与 POC 验证。' },
      { key: 'deploy', title: '搭建落地辅助', body: '成熟方案全程陪跑，配套系统培训与交付支持。' },
      { key: 'custom', title: '企业定制开发', body: '深度集成业务系统，提供长期运维保障。' }
    ]
  },
  cases: {
    title: '真实业务，真实结果',
    body: 'FastGPT 已在知识管理、投研生产与费用审核等关键流程中持续创造价值。',
    previous: '上一个案例',
    next: '下一个案例',
    items: [
      {
        key: 'cetc',
        title: '缩短新员工适应期，构建研发知识助手',
        metrics: [
          { value: '1 周+', label: '培训周期缩短' },
          { value: '10%', label: '重复咨询降低' },
          { value: '30s', label: '检索耗时' }
        ]
      },
      {
        key: 'cms',
        title: '重塑投研生产力，基金研报自动化生成',
        metrics: [
          { value: '90%+', label: '自动化率超过' },
          { value: '<1%', label: '数据差错' },
          { value: '90%', label: '制作耗时缩短' }
        ]
      },
      {
        key: 'snow',
        title: '深度集成 OA 系统，费用报销智能审核',
        metrics: [
          { value: '50%', label: '审核提效' },
          { value: '70%', label: '异常检出提升' },
          { value: '60%', label: '终审错误降低' }
        ]
      }
    ]
  },
  customers: {
    title: '与 1000+ 企业一起，把 AI 放进真实业务',
    body: '从开源探索到企业级生产，FastGPT 服务持续增长的团队。'
  },
  action: {
    title: '让你的 AI 项目，从一次有效沟通开始',
    body: '留下项目情况，FastGPT 商务团队会尽快与你联系。',
    form: '填写咨询表单',
    email: '发送邮件'
  },
  footer: {
    home: '首页',
    docs: '文档中心',
    github: 'GitHub',
    copyright: '广州环际云计算有限公司 版权所有'
  }
};

const enExperience: ContactExperienceCopy = {
  nav: { home: 'Back home', sales: 'Contact sales' },
  hero: {
    title: 'Turn your AI ambition into a system that works',
    body: 'Move from discovery and architecture to POC validation and production delivery with a team focused on measurable business value.',
    primaryAction: 'Start a conversation',
    secondaryAction: 'Explore FastGPT'
  },
  services: {
    title: 'One accountable team, from consulting to delivery',
    body: 'A proven method, a testable path, and practical support all the way into production.',
    items: [
      {
        key: 'community',
        title: 'Open-source ecosystem',
        body: 'Community templates and documentation help teams move quickly.'
      },
      {
        key: 'consult',
        title: 'Expert consulting',
        body: 'One-to-one discovery, architecture guidance, and POC validation.'
      },
      {
        key: 'deploy',
        title: 'Implementation support',
        body: 'End-to-end rollout guidance with training and delivery support.'
      },
      {
        key: 'custom',
        title: 'Enterprise customization',
        body: 'Deep integration with business systems and long-term support.'
      }
    ]
  },
  cases: {
    title: 'Real workflows. Measurable outcomes.',
    body: 'FastGPT creates durable value across knowledge management, investment research, and expense review.',
    previous: 'Previous case',
    next: 'Next case',
    items: [
      {
        key: 'cetc',
        title: 'Shorter new-hire ramp with an R&D knowledge assistant',
        metrics: [
          { value: '1 week+', label: 'Training cycle shortened' },
          { value: '10%', label: 'Repeat inquiries reduced' },
          { value: '30s', label: 'Retrieval time' }
        ]
      },
      {
        key: 'cms',
        title: 'Investment research reinvented with automated fund reports',
        metrics: [
          { value: '90%+', label: 'Automation rate' },
          { value: '<1%', label: 'Data error rate' },
          { value: '90%', label: 'Production time saved' }
        ]
      },
      {
        key: 'snow',
        title: 'Intelligent expense review through deep OA integration',
        metrics: [
          { value: '50%', label: 'Review efficiency' },
          { value: '70%', label: 'Anomaly detection lift' },
          { value: '60%', label: 'Final-review error drop' }
        ]
      }
    ]
  },
  customers: {
    title: 'Helping 1,000+ enterprises put AI into real workflows',
    body: 'FastGPT supports growing teams from open-source exploration to enterprise production.'
  },
  action: {
    title: 'Start your AI project with a useful conversation',
    body: 'Share your project context and the FastGPT sales team will get back to you shortly.',
    form: 'Complete the form',
    email: 'Send an email'
  },
  footer: {
    home: 'Home',
    docs: 'Documentation',
    github: 'GitHub',
    copyright: 'labring. All rights reserved.'
  }
};

const zhHantExperience: ContactExperienceCopy = {
  ...zhExperience,
  nav: { home: '返回首頁', sales: '商務諮詢' },
  hero: {
    title: '把複雜的 AI 落地，交給真正懂業務的團隊',
    body: '從需求診斷、架構設計到 POC 驗證與生產交付，讓每一步都圍繞真實業務價值推進。',
    primaryAction: '開始諮詢',
    secondaryAction: '了解 FastGPT'
  },
  services: {
    title: '從諮詢到交付，全程有人負責',
    body: '成熟的方法、可驗證的路徑，以及陪伴專案走進生產環境的專業團隊。',
    items: [
      { key: 'community', title: '開源生態支持', body: '社區模板文檔齊備，協助團隊快速上手。' },
      { key: 'consult', title: '專家諮詢支持', body: '1v1 診斷痛點，完成架構諮詢與 POC 驗證。' },
      { key: 'deploy', title: '搭建落地輔助', body: '成熟方案全程陪跑，配套系統培訓與交付支持。' },
      { key: 'custom', title: '企業定製開發', body: '深度整合業務系統，提供長期運維保障。' }
    ]
  },
  cases: {
    title: '真實業務，真實結果',
    body: 'FastGPT 已在知識管理、投研生產與費用審核等關鍵流程中持續創造價值。',
    previous: '上一個案例',
    next: '下一個案例',
    items: [
      {
        key: 'cetc',
        title: '縮短新員工適應期，構建研發知識助手',
        metrics: [
          { value: '1 週+', label: '培訓週期縮短' },
          { value: '10%', label: '重複諮詢降低' },
          { value: '30s', label: '檢索耗時' }
        ]
      },
      {
        key: 'cms',
        title: '重塑投研生產力，基金研報自動化生成',
        metrics: [
          { value: '90%+', label: '自動化率超過' },
          { value: '<1%', label: '數據差錯' },
          { value: '90%', label: '製作耗時縮短' }
        ]
      },
      {
        key: 'snow',
        title: '深度整合 OA 系統，費用報銷智能審核',
        metrics: [
          { value: '50%', label: '審核提效' },
          { value: '70%', label: '異常檢出提升' },
          { value: '60%', label: '終審錯誤降低' }
        ]
      }
    ]
  },
  customers: {
    title: '與 1000+ 企業一起，把 AI 放進真實業務',
    body: '從開源探索到企業級生產，FastGPT 服務持續成長的團隊。'
  },
  action: {
    title: '讓你的 AI 專案，從一次有效溝通開始',
    body: '留下專案情況，FastGPT 商務團隊會盡快與你聯絡。',
    form: '填寫諮詢表單',
    email: '發送郵件'
  },
  footer: {
    home: '首頁',
    docs: '文檔中心',
    github: 'GitHub',
    copyright: '廣州環際雲計算有限公司 版權所有'
  }
};

export function getContactExperienceCopy(locale: string): ContactExperienceCopy {
  if (locale === 'zh') return zhExperience;
  if (locale === 'zh-hant') return zhHantExperience;
  return enExperience;
}
