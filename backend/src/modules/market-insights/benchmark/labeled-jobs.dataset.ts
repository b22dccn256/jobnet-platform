import type { LabeledJobSample } from '../evaluate-classifier.util';

/**
 * Bộ 96 mẫu tin tuyển dụng đa ngôn ngữ đã gán nhãn thủ công (Việt / Anh / Đức / Hàn)
 * dùng để đo Accuracy, Precision, Recall và Macro-F1 của bộ phân loại TF-IDF.
 * Phân bố: 11 mẫu x 8 ngành chuẩn + 8 mẫu "Ngành nghề khác" = 96 mẫu.
 */
export const LABELED_JOBS_BENCHMARK: LabeledJobSample[] = [
  // 1. Công nghệ thông tin & Phần mềm (11)
  {
    title: 'Senior Backend NestJS Engineer',
    skills: ['TypeScript', 'NestJS', 'MongoDB', 'Docker'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'en',
  },
  {
    title: 'Lập trình viên Frontend ReactJS / Next.js',
    skills: ['React', 'Next.js', 'TypeScript'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'vi',
  },
  {
    title: 'Fullstack Web Developer (NodeJS + Vue)',
    rawCategory: 'Software Development',
    skills: ['NodeJS', 'Vue'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'en',
  },
  {
    title: '[IT 운영 PM 채용 - POSCO DX 베트남법인]',
    skills: ['Java', 'C#', 'Project Manager', 'ERP', 'Spring'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'ko',
  },
  {
    title: 'DevOps & Cloud Platform Engineer',
    skills: ['Kubernetes', 'Docker', 'AWS', 'CI/CD'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'en',
  },
  {
    title: 'Kỹ sư Kiểm thử phần mềm (QA Automation Tester)',
    skills: ['Selenium', 'Playwright', 'Testing'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'vi',
  },
  {
    title: 'Mobile Developer (Flutter / React Native)',
    skills: ['Flutter', 'React Native', 'iOS', 'Android'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'en',
  },
  {
    title: 'Senior PHP Laravel Developer',
    skills: ['PHP', 'Laravel', 'MySQL'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'en',
  },
  {
    title: 'Softwareentwickler Java / Spring Boot (m/w/d)',
    skills: ['Java', 'Spring', 'Informatik'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'de',
  },
  {
    title: 'Chuyên viên An toàn thông tin & Bảo mật hệ thống',
    skills: ['Security', 'Network', 'Linux'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'vi',
  },
  {
    title: 'Systemadministrator Windows & Cloud Infrastructure (m/w/d)',
    skills: ['Systemadministrator', 'Sysadmin', 'Cloud'],
    expectedCategory: 'Công nghệ thông tin & Phần mềm',
    language: 'de',
  },

  // 2. Dữ liệu & Trí tuệ nhân tạo (AI) (11)
  {
    title: 'Senior Data Engineer (Spark / ETL)',
    skills: ['Python', 'Spark', 'ETL', 'SQL'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },
  {
    title: 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
    skills: ['Power BI', 'Tableau', 'SQL'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'vi',
  },
  {
    title: 'Machine Learning / AI Engineer (LLM & NLP)',
    skills: ['Python', 'LLM', 'NLP', 'PyTorch'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },
  {
    title: 'Kỹ sư Trí tuệ nhân tạo & Computer Vision',
    skills: ['Computer Vision', 'Deep Learning', 'Python'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'vi',
  },
  {
    title: 'Data Scientist - Risk Modeling',
    skills: ['Data Science', 'Python', 'Statistics'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },
  {
    title: 'Business Intelligence & Big Data Specialist',
    skills: ['Business Intelligence', 'Big Data', 'ETL'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },
  {
    title: 'Datenanalyst / BI Specialist (m/w/d)',
    skills: ['Datenanalyst', 'Analytics', 'Power BI'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'de',
  },
  {
    title: 'AI Research Scientist - Generative Models',
    skills: ['Research Scientist', 'Deep Learning', 'AI'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },
  {
    title: 'Chuyên gia Kỹ thuật dữ liệu (Data Platform & Analytics)',
    skills: ['Data', 'Analytics', 'Big Data'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'vi',
  },
  {
    title: 'KI / ML Engineer für Automatisierung (m/w/d)',
    skills: ['KI', 'Machine Learning', 'Python'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'de',
  },
  {
    title: 'Junior Data Analytics & Python Developer',
    skills: ['Python', 'Data Analyst', 'Tableau'],
    expectedCategory: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    language: 'en',
  },

  // 3. Thiết kế & Sáng tạo (UI/UX) (11)
  {
    title: 'Senior UI/UX Product Designer',
    skills: ['Figma', 'UI/UX', 'Product Design'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'en',
  },
  {
    title: 'Nhân viên Thiết kế Đồ họa & Branding',
    skills: ['Photoshop', 'Illustrator', 'Branding'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'vi',
  },
  {
    title: 'Graphic Designer & Motion Graphics Artist',
    skills: ['Graphic', 'Motion', 'Illustrator'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'en',
  },
  {
    title: 'Chuyên viên Video Editor & Thiết kế sáng tạo',
    skills: ['Video Editor', 'Creative', 'Photoshop'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'vi',
  },
  {
    title: 'Mediengestalter Digital & Print (m/w/d)',
    skills: ['Mediengestalter', 'Grafikdesign', 'Photoshop'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'de',
  },
  {
    title: 'UX Researcher & Interaction Designer',
    skills: ['UX Researcher', 'Figma', 'UI'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'en',
  },
  {
    title: '3D Artist & Thiết kế Nội thất',
    skills: ['3D', 'Noi that', 'Design'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'vi',
  },
  {
    title: 'Art Director - Creative Studio',
    skills: ['Art Director', 'Branding', 'Creative'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'en',
  },
  {
    title: 'Grafikdesigner Marketing Materials (m/w/d)',
    skills: ['Grafik', 'Illustrator', 'Photoshop'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'de',
  },
  {
    title: 'Product Designer (Design System & Mobile App)',
    rawCategory: 'Design',
    skills: ['Figma', 'Product Design'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'en',
  },
  {
    title: 'Trưởng nhóm Thiết kế UI/UX & Đồ họa',
    skills: ['UI/UX', 'Figma', 'Graphic'],
    expectedCategory: 'Thiết kế & Sáng tạo (UI/UX)',
    language: 'vi',
  },

  // 4. Marketing & Truyền thông (11)
  {
    title: 'Digital Marketing & SEO Specialist',
    skills: ['SEO', 'Google Ads', 'Facebook Ads'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },
  {
    title: 'Chuyên viên Content Marketing & Truyền thông thương hiệu',
    skills: ['Content', 'Copywriter', 'Social Media'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'vi',
  },
  {
    title: 'Performance Marketing Manager (TikTok & Ecommerce)',
    skills: ['Performance', 'TikTok', 'Ecommerce'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },
  {
    title: 'Online Marketing Manager SEO / SEA (m/w/d)',
    skills: ['Onlinemarketing', 'SEO', 'SEM'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'de',
  },
  {
    title: 'PR & Brand Communications Lead',
    skills: ['PR', 'Brand', 'Event'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },
  {
    title: 'Chuyên viên Thương mại điện tử & Livestream',
    skills: ['Thuong mai dien tu', 'Livestream', 'Social Media'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'vi',
  },
  {
    title: 'Growth Marketing & Media Buyer',
    skills: ['Growth', 'Media Buyer', 'Facebook Ads'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },
  {
    title: 'Senior Technical Copywriter & Content Creator',
    rawCategory: 'Marketing',
    skills: ['Copywriter', 'Content Creator'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },
  {
    title: 'Mitarbeiter Kommunikation & Werbung (m/w/d)',
    skills: ['Kommunikation', 'Werbung', 'Social Media'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'de',
  },
  {
    title: 'Nhân viên chạy quảng cáo Google Ads & SEO Website',
    skills: ['Google Ads', 'SEO', 'Marketing'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'vi',
  },
  {
    title: 'Freelance Writer - Tech Blog & Brand Stories',
    rawCategory: 'Writing',
    skills: ['Freelance Writer', 'Content'],
    expectedCategory: 'Marketing & Truyền thông',
    language: 'en',
  },

  // 5. Kinh doanh & Bán hàng (11)
  {
    title: 'B2B Sales & Business Development Executive',
    skills: ['Sales', 'B2B', 'Business Development'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'en',
  },
  {
    title: 'Nhân viên Kinh doanh & Chăm sóc khách hàng',
    skills: ['Kinh doanh', 'Ban hang', 'CRM'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'vi',
  },
  {
    title: 'Inside Sales Representative & Account Executive',
    skills: ['Account Executive', 'Sales', 'Telesales'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'en',
  },
  {
    title: 'Customer Success Manager (SaaS B2B)',
    rawCategory: 'Customer Service',
    skills: ['Customer Success', 'Onboarding', 'CRM'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'en',
  },
  {
    title: 'Vertriebsmitarbeiter im Außendienst (m/w/d)',
    skills: ['Vertrieb', 'B2B', 'CRM'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'de',
  },
  {
    title: 'Kaufmännischer Sachbearbeiter Kundenbetreuung (m/w/d)',
    skills: ['Kundenbetreuung', 'Sachbearbeiter', 'Kaufmann'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'de',
  },
  {
    title: 'Chuyên viên Tư vấn Xuất nhập khẩu & Phát triển thị trường',
    skills: ['Xuat nhap khau', 'Tu van', 'Business Development'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'vi',
  },
  {
    title: 'Key Account Manager - Retail & E-Commerce',
    skills: ['Account Manager', 'Retail', 'Sales'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'en',
  },
  {
    title: 'Produktspezialist:in (German-speaking)',
    rawCategory: 'Customer Service',
    skills: ['api', 'JavaScript', 'SaaS'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'de',
  },
  {
    title: 'Filialleiter / Store Sales Manager (m/w/d)',
    skills: ['Filialleiter', 'Retail', 'Verkauf'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'de',
  },
  {
    title: 'Chuyên viên Telesales Bất động sản',
    skills: ['Telesales', 'Bat dong san', 'Ban hang'],
    expectedCategory: 'Kinh doanh & Bán hàng',
    language: 'vi',
  },

  // 6. Tài chính, Kế toán & Kiểm toán (11)
  {
    title: 'Trưởng Phòng Tài Chính Kế Toán (Chief Accountant)',
    rawCategory: 'Accounting',
    skills: ['Ke toan truong', 'Tai chinh'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'vi',
  },
  {
    title: 'Senior Financial Analyst & FP&A',
    skills: ['Financial Analyst', 'Finance', 'Excel'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'en',
  },
  {
    title: 'Kế toán Thuế & Công nợ Tổng hợp',
    skills: ['Ke toan', 'Thue', 'Cong no'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'vi',
  },
  {
    title: 'Internal Auditor & Risk Compliance',
    skills: ['Auditor', 'Kiem toan', 'Finance'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'en',
  },
  {
    title: 'Kreditsachbearbeiter / Credit Analysis Specialist (m/w/d)',
    skills: ['Credit Analysis', 'Banking', 'Finance'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'de',
  },
  {
    title: 'Bilanzbuchhalter / Steuerfachangestellte (m/w/d)',
    skills: ['Bilanzbuchhalter', 'Buchhaltung', 'Steuer'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'de',
  },
  {
    title: 'Investment & Fintech Portfolio Analyst',
    skills: ['Investment', 'Fintech', 'Finance'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'en',
  },
  {
    title: 'Financial Controller - Manufacturing',
    skills: ['Controlling', 'Controller', 'Accounting'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'en',
  },
  {
    title: 'Chuyên viên Tín dụng & Thẩm định Ngân hàng',
    skills: ['Ngan hang', 'Credit', 'Tai chinh'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'vi',
  },
  {
    title: 'Wirtschaftsprüfer & Tax Advisory Associate (m/w/d)',
    skills: ['Wirtschaftspruefer', 'Tax', 'Buchhalter'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'de',
  },
  {
    title: 'Thủ quỹ & Kế toán viên Thanh toán',
    skills: ['Thu quy', 'Ke toan'],
    expectedCategory: 'Tài chính, Kế toán & Kiểm toán',
    language: 'vi',
  },

  // 7. Nhân sự, Hành chính & Biên phiên dịch (11)
  {
    title: 'Talent Acquisition & Technical Recruiter',
    rawCategory: 'Human Resources',
    skills: ['Recruitment', 'Talent Acquisition', 'HR'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'en',
  },
  {
    title: 'Chuyên viên Nhân sự Tổng hợp (C&B / Payroll)',
    skills: ['Nhan su', 'Payroll', 'HR'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },
  {
    title: 'Personalreferent Recruiting & Onboarding (m/w/d)',
    skills: ['Personalreferent', 'Rekrutierung', 'Personal'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'de',
  },
  {
    title: 'Biên phiên dịch Tiếng Hàn Quốc (Korean Interpreter)',
    skills: ['Korean', 'Interpreter', 'Tieng Han'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },
  {
    title: 'Japanese Communicator & Comtor (IT Translator)',
    skills: ['Japanese', 'Translator', 'Tieng Nhat'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'en',
  },
  {
    title: 'Hành chính Văn phòng & Trợ lý Giám đốc',
    skills: ['Hanh chinh', 'Van phong', 'Tro ly'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },
  {
    title: 'Office Manager & Executive Assistant (m/w/d)',
    skills: ['Office Manager', 'Assistant', 'Sekretariat'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'de',
  },
  {
    title: 'Chuyên viên Pháp lý Doanh nghiệp (Legal Counsel)',
    skills: ['Legal', 'Phap ly', 'Luat'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },
  {
    title: 'Rechtsanwalt Arbeitsrecht & Compliance (m/w/d)',
    skills: ['Rechtsanwalt', 'Jurist', 'Legal'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'de',
  },
  {
    title: 'Nhân viên Tuyển dụng & Đào tạo Nội bộ',
    skills: ['Tuyen dung', 'Nhan su'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },
  {
    title: 'Phiên dịch viên Tiếng Trung Quốc hiện trường',
    skills: ['Chinese', 'Phien dich', 'Tieng Trung'],
    expectedCategory: 'Nhân sự, Hành chính & Biên phiên dịch',
    language: 'vi',
  },

  // 8. Kỹ thuật, Xây dựng & Chuỗi cung ứng (11)
  {
    title: 'Chuyên Viên Thiết Kế Cầu Đường & Kết cấu',
    skills: ['Xay dung', 'Cau duong'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'vi',
  },
  {
    title: 'Bauingenieur / Bauleiter Hochbau (m/w/d)',
    skills: ['Bauingenieur', 'Bauleiter', 'Hochbau'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'de',
  },
  {
    title: 'Supply Chain & Logistics Operations Manager',
    skills: ['Supply Chain', 'Logistics', 'Warehouse'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'en',
  },
  {
    title: 'Kỹ sư Cơ khí Tự động hóa Nhà máy',
    skills: ['Co khi', 'Tu dong hoa', 'San xuat'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'vi',
  },
  {
    title: 'Procurement & Purchasing Specialist (Thu mua vật tư)',
    skills: ['Procurement', 'Purchasing', 'Vat tu'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'en',
  },
  {
    title: 'Ingenieur Versorgungstechnik & Elektrotechnik (m/w/d)',
    skills: ['Ingenieur', 'Elektrotechnik', 'Versorgungstechnik'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'de',
  },
  {
    title: 'Kỹ sư Giám sát Thi công Công trình dân dụng',
    skills: ['Giam sat', 'Thi cong', 'Cong trinh'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'vi',
  },
  {
    title: 'Projektleiter Maschinenbau & Produktion (m/w/d)',
    skills: ['Projektleiter', 'Maschinenbau', 'Produktion'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'de',
  },
  {
    title: 'Nhân viên Quản lý Kho vận & Chuỗi cung ứng',
    skills: ['Kho van', 'Chuoi cung ung', 'Logistics'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'vi',
  },
  {
    title: 'QC Laboratory & Manufacturing Quality Technician',
    skills: ['QC', 'Manufacturing', 'Phong thi nghiem'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'en',
  },
  {
    title: 'Werkstudent Projektmanagement Bau & Haustechnik (m/w/d)',
    skills: ['Projektmanagement', 'Haustechnik', 'Techniker'],
    expectedCategory: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    language: 'de',
  },

  // 9. Ngành nghề khác (8) — tin không khớp 8 ngành trên
  {
    title: 'Senior Chef & Kitchen Supervisor',
    skills: ['Culinary', 'Food Safety'],
    expectedCategory: 'Ngành nghề khác',
    language: 'en',
  },
  {
    title: 'Bác sĩ Đa khoa & Điều dưỡng trưởng',
    skills: ['Y te', 'Kham chua benh'],
    expectedCategory: 'Ngành nghề khác',
    language: 'vi',
  },
  {
    title: 'Chuyên viên Chăm sóc Sắc đẹp & Spa Therapist',
    skills: ['Beauty', 'Wellness', 'Skincare'],
    expectedCategory: 'Ngành nghề khác',
    language: 'vi',
  },
  {
    title: 'Personal Fitness Trainer & Yoga Instructor',
    skills: ['Fitness', 'Gym', 'Nutrition'],
    expectedCategory: 'Ngành nghề khác',
    language: 'en',
  },
  {
    title: 'Pflegefachkraft / Gesundheits- und Krankenpfleger (m/w/d)',
    skills: ['Pflege', 'Gesundheitswesen'],
    expectedCategory: 'Ngành nghề khác',
    language: 'de',
  },
  {
    title: 'Phi công & Tiếp viên hàng không',
    skills: ['Aviation', 'Cabin Crew'],
    expectedCategory: 'Ngành nghề khác',
    language: 'vi',
  },
  {
    title: 'Erzieher / Sozialpädagoge Kindergarten (m/w/d)',
    skills: ['Pädagogik', 'Kita'],
    expectedCategory: 'Ngành nghề khác',
    language: 'de',
  },
  {
    title: 'Giáo viên Tiếng Anh & Giảng viên Tiểu học',
    skills: ['Teaching', 'IELTS', 'Classroom'],
    expectedCategory: 'Ngành nghề khác',
    language: 'vi',
  },
];
