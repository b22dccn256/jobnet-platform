import * as bcrypt from 'bcrypt';
import * as fs from 'fs';
import * as path from 'path';
import mongoose from 'mongoose';
import { ApplicationStatus } from './common/enums/application-status.enum';
import { JobStatus } from './common/enums/job-status.enum';
import { Role } from './common/enums/role.enum';
import { Application, ApplicationSchema } from './modules/applications/schemas/applications.schema';
import { Category, CategorySchema } from './modules/categories/schemas/categories.schema';
import { CompanyFollow, CompanyFollowSchema } from './modules/company-follows/schemas/company-follows.schema';
import { Company, CompanySchema } from './modules/companies/schemas/companies.schema';
import { JobLike, JobLikeSchema } from './modules/job-likes/schemas/job-likes.schema';
import { Job, JobSchema } from './modules/jobs/schemas/jobs.schema';
import {
  PremiumPackage,
  PremiumPackageSchema,
} from './modules/premium-packages/schemas/premium-packages.schema';
import { Course, CourseSchema } from './modules/profile/courses/schemas/courses.schema';
import { Education, EducationSchema } from './modules/profile/educations/schemas/educations.schema';
import { Language, LanguageSchema } from './modules/profile/languages/schemas/languages.schema';
import { Project, ProjectSchema } from './modules/profile/projects/schemas/projects.schema';
import {
  WorkExperience,
  WorkExperienceSchema,
} from './modules/profile/work-experiences/schemas/work-experiences.schema';
import {
  RecruiterPremium,
  RecruiterPremiumSchema,
} from './modules/recruiter-premium/schemas/recruiter-premium.schema';
import { User, UserSchema } from './modules/users/schemas/users.schema';

function loadEnvFile() {
  const candidates = [
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../../.env'),
  ];
  const envPath = candidates.find((p) => fs.existsSync(p));
  if (!envPath) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const rawVal = trimmed.slice(eqIndex + 1).trim();
    const val = rawVal.replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

interface SeedEmployerSpec {
  email: string;
  fullName: string;
  phone: string;
  company: {
    name: string;
    description: string;
    address: string;
    website: string;
    size: string;
    industry: string;
  };
  hasPremium?: boolean;
  jobs: Array<{
    categorySlug: string;
    title: string;
    description: string;
    requirements: string;
    benefits: string;
    skills: string[];
    location: string;
    workMode: 'onsite' | 'remote' | 'hybrid';
    level: 'intern' | 'junior' | 'middle' | 'senior';
    education: string;
    salaryMin: number;
    salaryMax: number;
    status: JobStatus;
  }>;
}

interface SeedCandidateSpec {
  email: string;
  fullName: string;
  phone: string;
  avatar?: string;
  isVerified: boolean;
  bio: string;
  skills: string[];
  desiredTitle: string;
  desiredLevel: 'intern' | 'junior' | 'middle' | 'senior';
  desiredSalaryMin: number;
  desiredLocation: string;
  education: { school: string; major: string; degree: string; startYear: number; endYear: number };
  experience?: {
    position: string;
    company: string;
    monthsAgoStart: number;
    monthsAgoEnd?: number;
    description: string;
  };
  project?: { name: string; description: string; technologies: string[] };
  language?: { name: string; level: string };
  course?: { name: string; organization: string };
}

const EXTRA_EMPLOYERS: SeedEmployerSpec[] = [
  {
    email: 'employer1@jobnet.local',
    fullName: 'Trần Minh Quang',
    phone: '0902111222',
    hasPremium: true,
    company: {
      name: 'Công ty Cổ phần Công nghệ FinTech Á Châu',
      description: 'Phát triển nền tảng ví điện tử, cổng thanh toán và giải pháp tài chính số cho SME.',
      address: 'Hà Nội',
      website: 'https://fintech-achau.example.com',
      size: '50-150 nhân viên',
      industry: 'Công nghệ thông tin',
    },
    jobs: [
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'Senior Backend Engineer (Node.js / NestJS)',
        description:
          '- Thiết kế, phát triển và tối ưu các dịch vụ RESTful API & microservice cho nền tảng thanh toán bằng Node.js (NestJS) và TypeScript.\n- Phối hợp cùng đội ngũ Product, Mobile và QA để phân tích nghiệp vụ, ước lượng effort và đảm bảo tiến độ sprint.\n- Tối ưu hiệu năng truy vấn MongoDB/Redis, xử lý concurrency và đảm bảo an toàn giao dịch tài chính.\n- Thực hiện code review, viết tài liệu kỹ thuật và hướng dẫn (mentor) các thành viên Junior/Middle.',
        requirements:
          '- Từ 4–5 năm kinh nghiệm phát triển Backend với Node.js/TypeScript (có kinh nghiệm thực tế NestJS là lợi thế lớn).\n- Thành thạo MongoDB hoặc PostgreSQL, hiểu rõ indexing, transaction và caching với Redis.\n- Có kinh nghiệm làm việc với Docker, message queue (RabbitMQ/Kafka) và triển khai CI/CD.\n- Nắm vững bảo mật API (JWT, OAuth2, rate limiting, phòng chống OWASP Top 10).\n- Điểm cộng: Đã từng tham gia hệ thống FinTech, ví điện tử hoặc đối soát thanh toán.',
        benefits:
          '- Mức lương cạnh tranh: 32 – 48 triệu VNĐ/tháng (thỏa thuận theo năng lực).\n- Thưởng tháng 13, thưởng hiệu suất quý và xét tăng lương 2 lần/năm.\n- Đóng BHXH đầy đủ theo lương hợp đồng + gói bảo hiểm sức khỏe cá nhân.\n- Làm việc Hybrid (3 ngày lên văn phòng, 2 ngày remote), giờ làm linh hoạt.\n- Thời gian làm việc: Thứ 2 – Thứ 6 (08:30 – 17:30).',
        skills: ['TypeScript', 'NestJS', 'MongoDB', 'Redis', 'Docker'],
        location: 'Hà Nội',
        workMode: 'hybrid',
        level: 'senior',
        education: 'Đại học',
        salaryMin: 32000000,
        salaryMax: 48000000,
        status: JobStatus.Approved,
      },
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'Java Spring Boot Developer (Middle)',
        description:
          '- Phát triển và bảo trì các microservice tích hợp cổng thanh toán ngân hàng và đối soát tự động.\n- Xây dựng API hiệu năng cao, xử lý log, monitoring và fix bug phát sinh trên môi trường production.\n- Viết unit test, integration test và tham gia review code hàng tuần theo quy trình Agile/Scrum.\n- Phối hợp với DevOps tối ưu cấu hình triển khai trên Docker/Kubernetes.',
        requirements:
          '- Tối thiểu 2–3 năm kinh nghiệm lập trình Java (Java 17+) và Spring Boot.\n- Thành thạo cơ sở dữ liệu quan hệ (PostgreSQL/MySQL), JPA/Hibernate và thiết kế RESTful API.\n- Biết sử dụng Git, Docker và có tư duy tối ưu hiệu năng truy vấn SQL.\n- Điểm cộng: Có kinh nghiệm với Kafka/RabbitMQ, Redis hoặc hệ thống tài chính – ngân hàng.',
        benefits:
          '- Lương 20 – 32 triệu VNĐ/tháng (Gross) + thưởng dự án.\n- Lương tháng 13, phụ cấp ăn trưa 750.000đ/tháng và gửi xe miễn phí.\n- Môi trường product ổn định, team tech nhiệt tình, review lương định kỳ hàng năm.\n- Thời gian làm việc: Thứ 2 – Thứ 6 (08:30 – 18:00), nghỉ trưa 1.5 tiếng.',
        skills: ['Java', 'Spring', 'PostgreSQL', 'Docker'],
        location: 'Hà Nội',
        workMode: 'onsite',
        level: 'middle',
        education: 'Đại học',
        salaryMin: 20000000,
        salaryMax: 32000000,
        status: JobStatus.Approved,
      },
    ],
  },
  {
    email: 'employer2@jobnet.local',
    fullName: 'Lê Thu Trang',
    phone: '0903222333',
    hasPremium: true,
    company: {
      name: 'Saigon Digital Studio',
      description: 'Agency thiết kế sản phẩm số, thương mại điện tử và giải pháp Marketing tăng trưởng.',
      address: 'Hồ Chí Minh',
      website: 'https://saigondigital.example.com',
      size: '20-50 nhân viên',
      industry: 'Marketing & Truyền thông',
    },
    jobs: [
      {
        categorySlug: 'thiet-ke-ui-ux',
        title: 'UI/UX Designer (Web & Mobile App)',
        description:
          '- Nghiên cứu nhu cầu người dùng, xây dựng User Flow, Wireframe và Interactive Prototype cho các sản phẩm Web/Mobile App.\n- Thiết kế giao diện trực quan (UI) đảm bảo thẩm mỹ hiện đại, đồng nhất với Design System của khách hàng.\n- Phối hợp chặt chẽ với PM và Frontend Developer trong quá trình bàn giao thiết kế (handoff) và kiểm thử giao diện.\n- Tham gia cải tiến trải nghiệm người dùng dựa trên dữ liệu hành vi và phản hồi thực tế.',
        requirements:
          '- Từ 1–2 năm kinh nghiệm ở vị trí UI/UX Designer (chấp nhận ứng viên Fresher có portfolio ấn tượng).\n- Sử dụng thành thạo Figma (Auto Layout, Variants, Components, Prototyping).\n- Hiểu nguyên tắc thiết kế responsive Web và guidelines của iOS/Android.\n- Bắt buộc đính kèm Portfolio (Behance, Dribbble hoặc link Figma) thể hiện rõ quy trình giải quyết bài toán.',
        benefits:
          '- Thu nhập 11 – 18 triệu VNĐ/tháng tùy năng lực + thưởng dự án.\n- Cấp MacBook và màn hình thiết kế độ phân giải cao.\n- Làm việc Hybrid linh hoạt, hỗ trợ chi phí khóa học nâng cao chuyên môn.\n- Teambuilding 2 lần/năm, pantry trà – cà phê – snack miễn phí.',
        skills: ['Figma', 'UI/UX', 'Design System', 'Prototype'],
        location: 'Hồ Chí Minh',
        workMode: 'hybrid',
        level: 'junior',
        education: 'Cao đẳng / Đại học',
        salaryMin: 11000000,
        salaryMax: 18000000,
        status: JobStatus.Approved,
      },
      {
        categorySlug: 'marketing-truyen-thong',
        title: 'Chuyên viên Digital Marketing & SEO',
        description:
          '- Lập kế hoạch, triển khai và tối ưu các chiến dịch quảng cáo trên Google Ads, Facebook Ads và TikTok Ads.\n- Nghiên cứu từ khóa, tối ưu SEO Onpage/Offpage và phối hợp team Content sản xuất bài viết tăng organic traffic.\n- Theo dõi, phân tích chỉ số (CPA, ROAS, CTR, Conversion Rate) qua Google Analytics 4 và lập báo cáo tuần/tháng.\n- Cập nhật xu hướng thị trường và đề xuất ý tưởng tối ưu phễu chuyển đổi.',
        requirements:
          '- Từ 1 năm kinh nghiệm thực chiến chạy Digital Marketing (ưu tiên từng quản lý ngân sách từ 30 triệu/tháng trở lên).\n- Sử dụng tốt Google Analytics 4, Meta Business Suite, Google Search Console và công cụ SEO cơ bản.\n- Tư duy số liệu nhạy bén, chủ động và có trách nhiệm với KPI doanh số.\n- Tốt nghiệp Cao đẳng/Đại học chuyên ngành Marketing, Truyền thông hoặc Kinh tế.',
        benefits:
          '- Lương cứng 9 – 15 triệu VNĐ/tháng + thưởng KPI theo hiệu quả chiến dịch.\n- Thưởng tháng 13, nghỉ phép 12 ngày/năm, đóng đầy đủ BHXH/BHYT/BHTN.\n- Môi trường agency trẻ trung, cơ hội thực chiến nhiều dự án đa ngành.',
        skills: ['Marketing', 'SEO', 'Google Analytics', 'Content'],
        location: 'Hồ Chí Minh',
        workMode: 'onsite',
        level: 'junior',
        education: 'Đại học',
        salaryMin: 9000000,
        salaryMax: 15000000,
        status: JobStatus.Approved,
      },
    ],
  },
  {
    email: 'employer3@jobnet.local',
    fullName: 'Phạm Hoàng Nam',
    phone: '0904333444',
    company: {
      name: 'CloudViet Data & AI Labs',
      description: 'Công ty phát triển nền tảng dữ liệu lớn, tìm kiếm thông minh và trợ lý ảo doanh nghiệp.',
      address: 'Đà Nẵng',
      website: 'https://cloudviet-ai.example.com',
      size: '10-50 nhân viên',
      industry: 'Công nghệ thông tin',
    },
    jobs: [
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'AI / Python Backend Developer',
        description:
          '- Xây dựng và tối ưu dịch vụ Backend Python (Flask/FastAPI) tích hợp mô hình ngôn ngữ lớn (LLM) và pipeline RAG.\n- Thiết kế luồng thu thập, làm sạch và đánh chỉ mục dữ liệu phục vụ tìm kiếm thông minh trên Elasticsearch/MongoDB.\n- Đánh giá chất lượng đầu ra của AI, tối ưu độ trễ (latency) và chi phí gọi API.\n- Phối hợp với team Frontend/Product để đưa tính năng AI vào sản phẩm thực tế.',
        requirements:
          '- Từ 2 năm kinh nghiệm lập trình Python Backend (FastAPI/Flask hoặc Django).\n- Có kinh nghiệm làm việc với MongoDB/PostgreSQL, RESTful API và Docker.\n- Hiểu biết về LLM API, prompt engineering, RAG hoặc embedding/vector search.\n- Điểm cộng: Đã từng sử dụng Elasticsearch, LangChain hoặc có sản phẩm AI cá nhân.',
        benefits:
          '- Mức lương: 20 – 32 triệu VNĐ/tháng.\n- Làm việc Remote 100%, linh hoạt sắp xếp thời gian theo kết quả công việc.\n- Cấp tài khoản AI coding tools & ngân sách học tập/chứng chỉ hàng năm.\n- Thưởng dự án và tháng 13 đầy đủ.',
        skills: ['Python', 'Flask', 'MongoDB', 'Elasticsearch', 'Docker'],
        location: 'Đà Nẵng',
        workMode: 'remote',
        level: 'middle',
        education: 'Đại học',
        salaryMin: 20000000,
        salaryMax: 32000000,
        status: JobStatus.Approved,
      },
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'Thực tập sinh Fullstack TypeScript',
        description:
          '- Tham gia phát triển các tính năng thực tế cho hệ thống quản trị web bằng React/Next.js và Node.js (NestJS).\n- Hỗ trợ kết nối RESTful API, sửa lỗi (fix bug) và viết unit test cơ bản dưới sự hướng dẫn của Mentor.\n- Làm việc theo quy trình Agile/Scrum, sử dụng Git/GitHub và tham gia Code Review hàng tuần.',
        requirements:
          '- Sinh viên năm 3–4 hoặc mới tốt nghiệp chuyên ngành CNTT, Kỹ thuật phần mềm hoặc ngành liên quan.\n- Nắm vững kiến thức nền tảng HTML5, CSS3, JavaScript (ES6+), OOP và cấu trúc dữ liệu cơ bản.\n- Đã từng làm đồ án môn học hoặc project cá nhân với React/Node.js (gửi kèm link GitHub là lợi thế).\n- Cam kết thực tập tối thiểu 4 ngày/tuần (Full-time hoặc Part-time linh hoạt).',
        benefits:
          '- Phụ cấp thực tập: 3.5 – 6 triệu VNĐ/tháng (tùy năng lực và số buổi làm việc).\n- Được Mentor 1-1 kèm cặp trực tiếp trên dự án thật.\n- Hỗ trợ dấu mộc và xác nhận báo cáo thực tập tốt nghiệp.\n- Xét lên Fresher/Junior chính thức sau 2–3 tháng thực tập.',
        skills: ['TypeScript', 'React', 'Next.js', 'NestJS'],
        location: 'Đà Nẵng',
        workMode: 'onsite',
        level: 'intern',
        education: 'Đại học',
        salaryMin: 3500000,
        salaryMax: 6000000,
        status: JobStatus.Approved,
      },
    ],
  },
  {
    email: 'employer4@jobnet.local',
    fullName: 'Vũ Thị Mai Anh',
    phone: '0905444555',
    company: {
      name: 'Mekong Commerce Logistics',
      description: 'Giải pháp quản lý vận hành kho bãi và bán hàng đa kênh cho hộ kinh doanh và SME.',
      address: 'Hồ Chí Minh',
      website: 'https://mekongcommerce.example.com',
      size: '50-100 nhân viên',
      industry: 'Kinh doanh / Thương mại điện tử',
    },
    jobs: [
      {
        categorySlug: 'kinh-doanh-ban-hang',
        title: 'Chuyên viên Phát triển Kinh doanh B2B (Sales SME)',
        description:
          '- Tìm kiếm, tiếp cận và tư vấn giải pháp phần mềm quản lý bán hàng – vận hành kho cho khách hàng doanh nghiệp SME.\n- Thực hiện gọi điện (cold calling), gửi báo giá, demo sản phẩm online/trực tiếp và đàm phán ký kết hợp đồng.\n- Quản lý phễu khách hàng trên hệ thống CRM, chăm sóc sau bán để gia hạn và upsell dịch vụ.\n- Phối hợp đội ngũ Customer Success hỗ trợ khách hàng triển khai ban đầu.',
        requirements:
          '- Tốt nghiệp Cao đẳng/Đại học các khối ngành Kinh tế, QTKD, Marketing hoặc có đam mê kinh doanh công nghệ.\n- Có từ 6 tháng – 1.5 năm kinh nghiệm Sales B2B, Telesales hoặc tư vấn phần mềm SaaS.\n- Giao tiếp tự tin, kỹ năng thuyết phục tốt và chịu được áp lực chỉ tiêu KPI.\n- Sử dụng thành thạo tin học văn phòng (Excel, PowerPoint) và các công cụ CRM cơ bản.',
        benefits:
          '- Lương cứng 8 – 12 triệu VNĐ/tháng + hoa hồng doanh số 10–20% (tổng thu nhập thực tế 15 – 25 triệu+/tháng).\n- Được đào tạo bài bản về kỹ năng bán hàng B2B và kiến thức sản phẩm.\n- Hưởng đầy đủ BHXH/BHYT/BHTN, du lịch công ty và thưởng nóng theo tháng/quý.',
        skills: ['Sales B2B', 'CRM', 'Đàm phán', 'Excel'],
        location: 'Hồ Chí Minh',
        workMode: 'onsite',
        level: 'junior',
        education: 'Cao đẳng / Đại học',
        salaryMin: 8000000,
        salaryMax: 25000000,
        status: JobStatus.Approved,
      },
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'Mobile Developer (Flutter / React Native)',
        description:
          '- Phát triển và tối ưu ứng dụng di động quản lý giao vận & kiểm kho trên cả iOS và Android.\n- Tích hợp RESTful API, push notification, bản đồ GPS và đồng bộ dữ liệu offline.\n- Theo dõi crash log, tối ưu hiệu năng render và thực hiện phát hành ứng dụng lên App Store / Google Play.',
        requirements:
          '- Từ 1.5–2.5 năm kinh nghiệm phát triển ứng dụng với Flutter (Dart) hoặc React Native (TypeScript).\n- Nắm vững quản lý state (Bloc/Riverpod hoặc Redux Toolkit), REST API và Git.\n- Điểm cộng: Có ứng dụng đã publish trên CH Play / App Store.',
        benefits:
          '- Lương 18 – 28 triệu VNĐ/tháng + thưởng quý theo KPI sản phẩm.\n- Làm việc Hybrid, cung cấp thiết bị test iOS/Android đầy đủ.\n- BHXH full lương, lương tháng 13 và team building hàng năm.',
        skills: ['Flutter', 'React Native', 'TypeScript', 'REST API'],
        location: 'Hồ Chí Minh',
        workMode: 'hybrid',
        level: 'middle',
        education: 'Đại học',
        salaryMin: 18000000,
        salaryMax: 28000000,
        status: JobStatus.Pending,
      },
    ],
  },
  {
    email: 'employer5@jobnet.local',
    fullName: 'Đặng Quốc Bảo',
    phone: '0906555666',
    company: {
      name: 'Hanoi Cyber & DevOps Solutions',
      description: 'Tư vấn hạ tầng Cloud, Kubernetes, giám sát hệ thống và an toàn thông tin.',
      address: 'Hà Nội',
      website: 'https://hanoicyber.example.com',
      size: '20-50 nhân viên',
      industry: 'Công nghệ thông tin',
    },
    jobs: [
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'DevOps / Cloud Engineer (Docker / AWS)',
        description:
          '- Thiết kế, vận hành và tối ưu hạ tầng Cloud trên AWS/GCP bằng Docker, Kubernetes và Terraform.\n- Xây dựng, duy trì pipeline CI/CD (GitHub Actions / GitLab CI) giúp đội ngũ Dev triển khai an toàn và tự động.\n- Thiết lập hệ thống giám sát (ELK Stack, Prometheus, Grafana), cảnh báo sự cố và tối ưu chi phí hạ tầng.\n- Phối hợp đảm bảo an toàn thông tin, backup/restore định kỳ.',
        requirements:
          '- Từ 2–3 năm kinh nghiệm quản trị Linux, Docker và ít nhất 1 nền tảng Cloud (AWS/GCP).\n- Thành thạo CI/CD (GitHub Actions/GitLab CI/Jenkins) và hiểu rõ mạng máy tính (DNS, Nginx, SSL/TLS).\n- Có kinh nghiệm với Kubernetes, ELK Stack hoặc Prometheus/Grafana là lợi thế lớn.',
        benefits:
          '- Mức lương 22 – 35 triệu VNĐ/tháng.\n- Tài trợ 100% chi phí thi chứng chỉ AWS/CKA khi đạt.\n- Làm việc Hybrid linh hoạt, thưởng tháng 13 và thưởng dự án.',
        skills: ['Docker', 'AWS', 'Linux', 'Kubernetes', 'Elasticsearch'],
        location: 'Hà Nội',
        workMode: 'hybrid',
        level: 'middle',
        education: 'Đại học',
        salaryMin: 22000000,
        salaryMax: 35000000,
        status: JobStatus.Approved,
      },
      {
        categorySlug: 'cong-nghe-thong-tin',
        title: 'QA / Automation Tester',
        description:
          '- Phân tích tài liệu yêu cầu, lập test plan, viết test case cho ứng dụng Web và RESTful API.\n- Xây dựng và bảo trì kịch bản kiểm thử tự động (E2E/API) bằng Playwright, Cypress hoặc Jest.\n- Log bug rõ ràng trên Jira, phối hợp Dev tái hiện và xác nhận sửa lỗi trước khi release.\n- Tích hợp bộ test tự động vào pipeline CI/CD.',
        requirements:
          '- Từ 1–2 năm kinh nghiệm kiểm thử phần mềm (có ít nhất 6 tháng làm Automation Test).\n- Thành thạo Postman, kiểm thử API và biết lập trình cơ bản với TypeScript/JavaScript hoặc Python.\n- Cẩn thận, tư duy phân tích tình huống biên tốt.',
        benefits:
          '- Lương 11 – 18 triệu VNĐ/tháng (tùy năng lực).\n- Đóng BHXH full lương, hỗ trợ ăn trưa và gửi xe.\n- Môi trường trẻ trung, rõ ràng lộ trình lên QA Lead.',
        skills: ['QA', 'Playwright', 'TypeScript', 'API Testing'],
        location: 'Hà Nội',
        workMode: 'onsite',
        level: 'junior',
        education: 'Đại học',
        salaryMin: 11000000,
        salaryMax: 18000000,
        status: JobStatus.Pending,
      },
    ],
  },
];

const BULK_COMPANIES: Array<{
  name: string;
  description: string;
  address: string;
  website: string;
  size: string;
  industry: string;
}> = [
  { name: 'VinaCloud Digital Solutions', description: 'Cung cấp nền tảng SaaS quản trị doanh nghiệp và hạ tầng điện toán đám mây cho SME Việt Nam.', address: 'Hồ Chí Minh', website: 'https://vinacloud.example.com', size: '50-150 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'VietPay FinTech Group', description: 'Phát triển hạ tầng thanh toán QR, ví doanh nghiệp và đối soát tài chính tự động.', address: 'Hà Nội', website: 'https://vietpay.example.com', size: '100-250 nhân viên', industry: 'Tài chính / Fintech' },
  { name: 'NovaAI Research Vietnam', description: 'Nghiên cứu ứng dụng AI tạo sinh, xử lý ngôn ngữ tiếng Việt và thị giác máy tính.', address: 'Hà Nội', website: 'https://novaai.example.com', size: '20-50 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'Sáng Tạo Pixel Studio', description: 'Thiết kế nhận diện thương hiệu, sản phẩm số và trải nghiệm người dùng cho startup.', address: 'Đà Nẵng', website: 'https://pixelstudio.example.com', size: '10-30 nhân viên', industry: 'Thiết kế & Sáng tạo' },
  { name: 'EduSpark EdTech', description: 'Nền tảng học trực tuyến tương tác và luyện thi chứng chỉ công nghệ cho sinh viên.', address: 'Hà Nội', website: 'https://eduspark.example.com', size: '50-100 nhân viên', industry: 'Giáo dục / EdTech' },
  { name: 'Harbor Logistics Tech', description: 'Số hóa chuỗi cung ứng, quản lý đội xe và theo dõi vận đơn thời gian thực.', address: 'Hồ Chí Minh', website: 'https://harborlog.example.com', size: '100-300 nhân viên', industry: 'Thương mại điện tử' },
  { name: 'GreenCart Commerce', description: 'Hệ sinh thái bán lẻ đa kênh và nền tảng thương mại điện tử nông sản sạch.', address: 'Hồ Chí Minh', website: 'https://greencart.example.com', size: '50-150 nhân viên', industry: 'Thương mại điện tử' },
  { name: 'SkyBridge Software', description: 'Gia công phần mềm xuất khẩu sang thị trường Nhật Bản, Singapore và châu Âu.', address: 'Đà Nẵng', website: 'https://skybridge.example.com', size: '150-300 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'HealthPlus Digital Care', description: 'Ứng dụng đặt lịch khám, hồ sơ sức khỏe điện tử và tư vấn bác sĩ từ xa.', address: 'Hồ Chí Minh', website: 'https://healthplus.example.com', size: '50-100 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'GrowthLab Performance', description: 'Agency tăng trưởng số chuyên sâu SEO, Performance Ads và dữ liệu khách hàng.', address: 'Hà Nội', website: 'https://growthlab.example.com', size: '20-50 nhân viên', industry: 'Marketing & Truyền thông' },
  { name: 'Kinetix Game & Interactive', description: 'Studio phát triển game mobile đa nền tảng và trải nghiệm tương tác 3D.', address: 'Hồ Chí Minh', website: 'https://kinetix.example.com', size: '30-80 nhân viên', industry: 'Thiết kế & Sáng tạo' },
  { name: 'DataPulse Analytics', description: 'Xây dựng kho dữ liệu BI, dự báo doanh số và phân tích hành vi người dùng.', address: 'Hà Nội', website: 'https://datapulse.example.com', size: '20-50 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'SmartRetail POS', description: 'Phần mềm quản lý bán hàng POS, hóa đơn điện tử và chăm sóc khách hàng cho chuỗi bán lẻ.', address: 'Hồ Chí Minh', website: 'https://smartretail.example.com', size: '100-200 nhân viên', industry: 'Thương mại điện tử' },
  { name: 'SecureNet Cyber Defense', description: 'Dịch vụ kiểm thử xâm nhập (Pentest), SOC 24/7 và bảo mật hệ thống đám mây.', address: 'Hà Nội', website: 'https://securenet.example.com', size: '30-70 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'Orion Mobile Labs', description: 'Phát triển ứng dụng iOS/Android hiệu năng cao cho khách hàng toàn cầu.', address: 'Đà Nẵng', website: 'https://orionlabs.example.com', size: '30-60 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'BrandCraft Media', description: 'Chiến lược nội dung đa kênh, truyền thông thương hiệu và sản xuất video số.', address: 'Hồ Chí Minh', website: 'https://brandcraft.example.com', size: '20-50 nhân viên', industry: 'Marketing & Truyền thông' },
  { name: 'NextStep HR Tech', description: 'Giải pháp quản trị nhân sự, chấm công thông minh và tính lương tự động.', address: 'Hà Nội', website: 'https://nextstephr.example.com', size: '50-100 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'BlueWave IoT Systems', description: 'Thiết kế phần mềm nhúng và nền tảng giám sát thiết bị IoT cho nhà máy thông minh.', address: 'Đà Nẵng', website: 'https://bluewave.example.com', size: '40-90 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'FinBridge Capital Tech', description: 'Nền tảng kết nối vốn lưu động và chấm điểm tín dụng cho doanh nghiệp vừa và nhỏ.', address: 'Hồ Chí Minh', website: 'https://finbridge.example.com', size: '50-120 nhân viên', industry: 'Tài chính / Fintech' },
  { name: 'UrbanStay PropTech', description: 'Nền tảng quản lý căn hộ dịch vụ, đặt phòng trực tuyến và tự động hóa vận hành.', address: 'Hồ Chí Minh', website: 'https://urbanstay.example.com', size: '30-80 nhân viên', industry: 'Thương mại điện tử' },
  { name: 'Lumina Design Collective', description: 'Tư vấn UX Research, Design System và thiết kế giao diện ứng dụng tài chính.', address: 'Hà Nội', website: 'https://lumina.example.com', size: '15-40 nhân viên', industry: 'Thiết kế & Sáng tạo' },
  { name: 'SwiftScale Cloud Ops', description: 'Tối ưu chi phí hạ tầng AWS/GCP, Kubernetes và tự động hóa triển khai DevSecOps.', address: 'Hà Nội', website: 'https://swiftscale.example.com', size: '20-50 nhân viên', industry: 'Công nghệ thông tin' },
  { name: 'Apex B2B Solutions', description: 'Tư vấn chuyển đổi số, triển khai CRM/ERP và giải pháp tăng trưởng doanh số B2B.', address: 'Hồ Chí Minh', website: 'https://apexb2b.example.com', size: '60-150 nhân viên', industry: 'Kinh doanh / Bán hàng' },
  { name: 'CentralHub Co-Tech', description: 'Trung tâm phát triển sản phẩm công nghệ và ươm tạo đội ngũ kỹ sư trẻ tại miền Trung.', address: 'Đà Nẵng', website: 'https://centralhub.example.com', size: '40-100 nhân viên', industry: 'Giáo dục / EdTech' },
];

const BULK_JOB_ROLES: Array<{
  categorySlug: string;
  title: string;
  description: string;
  requirements: string;
  benefits: string;
  skills: string[];
  workMode: 'onsite' | 'remote' | 'hybrid';
  level: 'intern' | 'junior' | 'middle' | 'senior';
  education: string;
  salaryMin: number;
  salaryMax: number;
}> = [
  { categorySlug: 'cong-nghe-thong-tin', title: 'Frontend Engineer (React / Next.js)', description: 'Phát triển giao diện web hiện đại, tối ưu Core Web Vitals và xây dựng thư viện UI dùng chung.', requirements: 'Thành thạo React, Next.js, TypeScript và tối ưu hiệu năng trình duyệt.', benefits: 'Lương tháng 13, thưởng dự án, làm việc hybrid linh hoạt.', skills: ['React', 'Next.js', 'TypeScript', 'CSS'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 20000000, salaryMax: 32000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Backend Developer (NestJS / TypeScript)', description: 'Thiết kế REST/GraphQL API, tối ưu truy vấn cơ sở dữ liệu và đảm bảo độ ổn định dịch vụ.', requirements: 'Từ 1.5 năm kinh nghiệm Node.js/NestJS, hiểu rõ MongoDB hoặc PostgreSQL.', benefits: 'Bảo hiểm sức khỏe cao cấp, hỗ trợ thiết bị làm việc.', skills: ['NestJS', 'TypeScript', 'Node.js', 'MongoDB'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 22000000, salaryMax: 34000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Senior Fullstack TypeScript Engineer', description: 'Dẫn dắt kiến trúc sản phẩm từ Frontend Next.js tới Backend Microservices chịu tải cao.', requirements: 'Trên 3 năm kinh nghiệm Fullstack TypeScript, Docker và CI/CD.', benefits: 'Gói ESOP, thưởng quý hấp dẫn, review lương 2 lần/năm.', skills: ['TypeScript', 'Next.js', 'NestJS', 'Docker', 'AWS'], workMode: 'remote', level: 'senior', education: 'Đại học', salaryMin: 35000000, salaryMax: 52000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Junior React / TypeScript Developer', description: 'Tham gia phát triển các tính năng giao diện khách hàng và bảng điều khiển quản trị.', requirements: 'Có nền tảng vững JavaScript/TypeScript, React và Git.', benefits: 'Mentor 1-1 cùng Senior, lộ trình tăng lương rõ ràng mỗi 6 tháng.', skills: ['React', 'TypeScript', 'Ant Design', 'Git'], workMode: 'onsite', level: 'junior', education: 'Đại học', salaryMin: 12000000, salaryMax: 18000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Python Data & AI Engineer', description: 'Xây dựng pipeline thu thập dữ liệu, hệ thống gợi ý và tích hợp mô hình AI vào sản phẩm.', requirements: 'Thành thạo Python, FastAPI/Flask, SQL và xử lý dữ liệu lớn.', benefits: 'Ngân sách học tập & chứng chỉ AI hàng năm, làm việc remote.', skills: ['Python', 'FastAPI', 'MongoDB', 'LLM', 'Docker'], workMode: 'remote', level: 'middle', education: 'Đại học', salaryMin: 24000000, salaryMax: 38000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Mobile Developer (Flutter)', description: 'Xây dựng và phát hành ứng dụng di động mượt mà trên cả iOS và Android.', requirements: 'Kinh nghiệm từ 1.5 năm với Flutter, Dart và quản lý state.', benefits: 'Cấp MacBook Pro, thưởng app release, du lịch công ty hàng năm.', skills: ['Flutter', 'Dart', 'Firebase', 'REST API'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 18000000, salaryMax: 30000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Mobile Developer (React Native)', description: 'Phát triển ứng dụng thương mại và thanh toán cho hàng trăm nghìn người dùng.', requirements: 'Kinh nghiệm React Native, TypeScript, tối ưu hiệu năng animation.', benefits: 'BHXH full lương, phụ cấp ăn trưa, thưởng lễ Tết.', skills: ['React Native', 'TypeScript', 'Redux', 'iOS'], workMode: 'hybrid', level: 'junior', education: 'Đại học', salaryMin: 15000000, salaryMax: 24000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'DevOps & Cloud Infrastructure Engineer', description: 'Tự động hóa triển khai Kubernetes, Terraform và giám sát hiệu năng hệ thống 24/7.', requirements: 'Kinh nghiệm AWS/GCP, Docker, Kubernetes và Linux.', benefits: 'Tài trợ thi chứng chỉ AWS/CKA, thưởng hiệu suất quý.', skills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Linux'], workMode: 'remote', level: 'senior', education: 'Đại học', salaryMin: 30000000, salaryMax: 48000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Golang Backend Engineer', description: 'Phát triển dịch vụ xử lý đồng thời cao, hàng đợi sự kiện Kafka và API đối tác.', requirements: 'Từ 2 năm kinh nghiệm Golang, PostgreSQL, Redis.', benefits: 'Thưởng tháng 13-14, chế độ chăm sóc sức khỏe toàn diện.', skills: ['Golang', 'PostgreSQL', 'Redis', 'Kafka', 'Docker'], workMode: 'hybrid', level: 'senior', education: 'Đại học', salaryMin: 32000000, salaryMax: 50000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'QA Automation Engineer (Playwright / Cypress)', description: 'Xây dựng bộ kiểm thử tự động E2E, kiểm thử API và tích hợp vào quy trình CI/CD.', requirements: 'Biết TypeScript/JavaScript, Playwright hoặc Cypress, tư duy kiểm thử tốt.', benefits: 'Môi trường chuyên nghiệp, giờ làm việc linh hoạt.', skills: ['Playwright', 'Cypress', 'TypeScript', 'QA', 'Postman'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 16000000, salaryMax: 26000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Thực tập sinh Frontend (React / Next.js)', description: 'Tham gia dự án thật cùng đội ngũ kỹ sư, học quy trình code review và Git workflow.', requirements: 'Sinh viên năm 3-4 CNTT, nắm cơ bản HTML/CSS, JavaScript và React.', benefits: 'Trợ cấp 5-7 triệu/tháng, xét lên nhân viên chính thức sau 3 tháng.', skills: ['React', 'Next.js', 'HTML/CSS', 'TypeScript'], workMode: 'onsite', level: 'intern', education: 'Đại học', salaryMin: 5000000, salaryMax: 7000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Thực tập sinh Backend Node.js', description: 'Hỗ trợ xây dựng API, viết unit test và làm việc với cơ sở dữ liệu MongoDB.', requirements: 'Sinh viên CNTT yêu thích Backend, biết cơ bản Node.js và REST API.', benefits: 'Trợ cấp thực tập, hỗ trợ dấu mộc và đề tài tốt nghiệp.', skills: ['Node.js', 'TypeScript', 'MongoDB', 'Express'], workMode: 'onsite', level: 'intern', education: 'Đại học', salaryMin: 4500000, salaryMax: 7000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Business Analyst (IT / Product BA)', description: 'Thu thập yêu cầu khách hàng, viết đặc tả SRS/User Story và phối hợp chặt với Dev/QA.', requirements: 'Từ 1.5 năm kinh nghiệm IT BA, sử dụng tốt Figma, Jira và SQL cơ bản.', benefits: 'Thưởng theo dự án, đào tạo kỹ năng Product Management.', skills: ['Business Analysis', 'Jira', 'SQL', 'Wireframe'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 18000000, salaryMax: 28000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Data Analyst (SQL / Power BI)', description: 'Xây dựng dashboard theo dõi tăng trưởng, phân tích phễu chuyển đổi và báo cáo ban lãnh đạo.', requirements: 'Thành thạo SQL, Power BI hoặc Looker Studio, có tư duy thống kê.', benefits: 'Môi trường dữ liệu lớn, thưởng KPI quý.', skills: ['SQL', 'Power BI', 'Python', 'Excel'], workMode: 'hybrid', level: 'junior', education: 'Đại học', salaryMin: 14000000, salaryMax: 22000000 },
  { categorySlug: 'thiet-ke-ui-ux', title: 'Senior Product Designer (UI/UX)', description: 'Dẫn dắt trải nghiệm sản phẩm SaaS, xây dựng Design System và tối ưu tỷ lệ chuyển đổi.', requirements: 'Từ 3 năm kinh nghiệm Product Design, portfolio thể hiện rõ tư duy giải quyết vấn đề.', benefits: 'MacBook Pro + màn hình 4K, làm việc linh hoạt, thưởng cuối năm.', skills: ['Figma', 'Design System', 'UX Research', 'Prototyping'], workMode: 'hybrid', level: 'senior', education: 'Đại học', salaryMin: 26000000, salaryMax: 40000000 },
  { categorySlug: 'thiet-ke-ui-ux', title: 'UI/UX Designer (Mobile & SaaS)', description: 'Thiết kế giao diện thân thiện cho ứng dụng di động và nền tảng quản trị web.', requirements: 'Thành thạo Figma, hiểu nguyên tắc thiết kế responsive và micro-interaction.', benefits: 'Môi trường sáng tạo, hỗ trợ chi phí khóa học thiết kế.', skills: ['Figma', 'UI/UX', 'Mobile Design', 'Prototype'], workMode: 'hybrid', level: 'middle', education: 'Cao đẳng / Đại học', salaryMin: 16000000, salaryMax: 26000000 },
  { categorySlug: 'thiet-ke-ui-ux', title: 'Junior UI Designer', description: 'Thiết kế landing page, banner chiến dịch và cập nhật component giao diện web.', requirements: 'Gu thẩm mỹ hiện đại, sử dụng tốt Figma và Adobe Illustrator.', benefits: 'Được hướng dẫn trực tiếp bởi Lead Designer, review lương 6 tháng/lần.', skills: ['Figma', 'UI Design', 'Illustrator', 'Landing Page'], workMode: 'onsite', level: 'junior', education: 'Cao đẳng / Đại học', salaryMin: 11000000, salaryMax: 16000000 },
  { categorySlug: 'marketing-truyen-thong', title: 'Performance Marketing Specialist', description: 'Triển khai và tối ưu ngân sách quảng cáo Meta Ads, Google Ads và TikTok Ads.', requirements: 'Từ 1.5 năm kinh nghiệm chạy Performance Ads, đọc hiểu chỉ số ROAS/CPA.', benefits: 'Lương cứng + thưởng doanh số chiến dịch, môi trường năng động.', skills: ['Google Ads', 'Meta Ads', 'Google Analytics', 'Performance'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 16000000, salaryMax: 26000000 },
  { categorySlug: 'marketing-truyen-thong', title: 'Content Marketing & SEO Executive', description: 'Lên kế hoạch nội dung blog, tối ưu SEO Onpage và xây dựng thông điệp thương hiệu.', requirements: 'Kỹ năng viết sắc bén, hiểu biết SEO cơ bản và các công cụ Ahrefs/SEMrush.', benefits: 'Thưởng KPI bài viết, môi trường trẻ trung cởi mở.', skills: ['SEO', 'Content Marketing', 'Copywriting', 'Ahrefs'], workMode: 'onsite', level: 'junior', education: 'Đại học', salaryMin: 11000000, salaryMax: 17000000 },
  { categorySlug: 'marketing-truyen-thong', title: 'Growth Marketing Lead', description: 'Xây dựng chiến lược tăng trưởng người dùng toàn phễu (Acquisition, Activation, Retention).', requirements: 'Trên 3 năm kinh nghiệm Growth/Digital Marketing cho sản phẩm công nghệ.', benefits: 'Lương cạnh tranh + thưởng cổ phần/KPI năm.', skills: ['Growth Marketing', 'CRM', 'Analytics', 'SEO'], workMode: 'hybrid', level: 'senior', education: 'Đại học', salaryMin: 28000000, salaryMax: 42000000 },
  { categorySlug: 'kinh-doanh-ban-hang', title: 'Account Executive (SaaS B2B)', description: 'Tìm kiếm khách hàng doanh nghiệp SME, demo giải pháp phần mềm và chốt hợp đồng.', requirements: 'Giao tiếp tự tin, có kinh nghiệm kinh doanh B2B hoặc phần mềm là điểm cộng lớn.', benefits: 'Lương cứng hấp dẫn + hoa hồng không giới hạn + thưởng nóng.', skills: ['Sales B2B', 'CRM', 'Demo sản phẩm', 'Đàm phán'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 15000000, salaryMax: 32000000 },
  { categorySlug: 'kinh-doanh-ban-hang', title: 'Customer Success Specialist', description: 'Đồng hành onboarding khách hàng doanh nghiệp, hỗ trợ vận hành và gia hạn gói dịch vụ.', requirements: 'Tận tâm, xử lý tình huống khéo léo, quen thuộc với các phần mềm SaaS.', benefits: 'Thưởng giữ chân khách hàng, bảo hiểm sức khỏe đầy đủ.', skills: ['Customer Success', 'CRM', 'Giao tiếp', 'Onboarding'], workMode: 'onsite', level: 'junior', education: 'Cao đẳng / Đại học', salaryMin: 12000000, salaryMax: 19000000 },
  { categorySlug: 'kinh-doanh-ban-hang', title: 'Trưởng nhóm Kinh doanh B2B', description: 'Xây dựng kế hoạch doanh số quý, đào tạo đội ngũ 5-8 chuyên viên kinh doanh.', requirements: 'Từ 3 năm kinh nghiệm Sales B2B, tối thiểu 1 năm vị trí quản lý nhóm.', benefits: 'Thu nhập 30-50 triệu gồm thưởng doanh số đội nhóm.', skills: ['Quản lý đội nhóm', 'Sales B2B', 'Chiến lược', 'CRM'], workMode: 'onsite', level: 'senior', education: 'Đại học', salaryMin: 25000000, salaryMax: 45000000 },
  { categorySlug: 'cong-nghe-thong-tin', title: 'Cybersecurity / Pentest Engineer', description: 'Đánh giá lỗ hổng bảo mật Web/API, tư vấn khắc phục và giám sát an toàn hệ thống.', requirements: 'Hiểu sâu OWASP Top 10, mạng máy tính và các công cụ Burp Suite.', benefits: 'Hỗ trợ thi chứng chỉ OSCP/CEH, lương thưởng hấp dẫn.', skills: ['Security', 'Pentest', 'Linux', 'OWASP', 'Networking'], workMode: 'hybrid', level: 'middle', education: 'Đại học', salaryMin: 24000000, salaryMax: 38000000 },
];

function buildInfiniteScrollEmployers(): SeedEmployerSpec[] {
  return BULK_COMPANIES.map((comp, idx) => {
    const roleA = BULK_JOB_ROLES[idx % BULK_JOB_ROLES.length];
    const roleB = BULK_JOB_ROLES[(idx + 7) % BULK_JOB_ROLES.length];
    const roleC = idx % 2 === 0 ? BULK_JOB_ROLES[(idx + 13) % BULK_JOB_ROLES.length] : null;
    const picked = [roleA, roleB, ...(roleC ? [roleC] : [])];

    return {
      email: `employer${idx + 6}@jobnet.local`,
      fullName: `Quản lý Tuyển dụng ${comp.name.split(' ')[0]}`,
      phone: `0907${String(100000 + idx).slice(-6)}`,
      hasPremium: idx % 3 === 0,
      company: comp,
      jobs: picked.map((r, jIdx) => ({
        ...r,
        title: jIdx === 0 ? r.title : `${r.title} – ${comp.address}`,
        location: comp.address,
        status: JobStatus.Approved,
      })),
    };
  });
}

const ALL_EXTRA_EMPLOYERS: SeedEmployerSpec[] = [
  ...EXTRA_EMPLOYERS,
  ...buildInfiniteScrollEmployers(),
];

const EXTRA_CANDIDATES: SeedCandidateSpec[] = [
  {
    email: 'candidate1@jobnet.local',
    fullName: 'Lê Minh Khôi',
    phone: '0913000001',
    avatar: 'avatar/candidate-1.png',
    isVerified: true,
    bio: 'Kỹ sư Backend chuyên sâu Node.js, NestJS và MongoDB với 3 năm kinh nghiệm hệ thống thanh toán.',
    skills: ['TypeScript', 'NestJS', 'MongoDB', 'Redis', 'Docker', 'PostgreSQL'],
    desiredTitle: 'Senior Backend NestJS Developer',
    desiredLevel: 'senior',
    desiredSalaryMin: 28000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Bách Khoa Hà Nội', major: 'Khoa học máy tính', degree: 'Kỹ sư Đại học', startYear: 2018, endYear: 2022 },
    experience: { position: 'Backend NestJS Developer', company: 'VNPAY Partner Tech', monthsAgoStart: 36, description: 'Xây dựng API thanh toán, tối ưu MongoDB và tích hợp Redis queue.' },
    project: { name: 'Cổng thanh toán SME Gateway', description: 'Xử lý 50k giao dịch/ngày bằng NestJS & MongoDB.', technologies: ['TypeScript', 'NestJS', 'MongoDB', 'Redis'] },
    language: { name: 'Tiếng Anh', level: 'TOEIC 820' },
  },
  {
    email: 'candidate2@jobnet.local',
    fullName: 'Phạm Thảo Vy',
    phone: '0913000002',
    avatar: 'avatar/candidate-2.png',
    isVerified: true,
    bio: 'Frontend Developer tập trung vào React, Next.js, Ant Design và tối ưu trải nghiệm người dùng.',
    skills: ['React', 'Next.js', 'TypeScript', 'Ant Design', 'Redux Toolkit'],
    desiredTitle: 'Frontend Developer (Next.js / React)',
    desiredLevel: 'junior',
    desiredSalaryMin: 15000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Học viện Công nghệ Bưu chính Viễn thông', major: 'Công nghệ thông tin', degree: 'Kỹ sư Đại học', startYear: 2021, endYear: 2025 },
    experience: { position: 'Frontend React Developer', company: 'Sun* Asterisk', monthsAgoStart: 14, monthsAgoEnd: 1, description: 'Phát triển giao diện quản trị Next.js và tích hợp REST API.' },
    project: { name: 'Dashboard Quản lý Nhân sự', description: 'Ứng dụng SPA với Next.js 14 và Ant Design.', technologies: ['React', 'Next.js', 'TypeScript', 'Ant Design'] },
    language: { name: 'Tiếng Anh', level: 'IELTS 6.5' },
  },
  {
    email: 'candidate3@jobnet.local',
    fullName: 'Nguyễn Hoàng Long',
    phone: '0913000003',
    avatar: 'avatar/candidate-3.png',
    isVerified: true,
    bio: 'Lập trình viên Python & AI đam mê xây dựng chatbot LLM, tìm kiếm Elasticsearch và thu thập dữ liệu.',
    skills: ['Python', 'Flask', 'Scrapy', 'MongoDB', 'Elasticsearch', 'Docker'],
    desiredTitle: 'Python AI / Data Engineer',
    desiredLevel: 'middle',
    desiredSalaryMin: 22000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Công nghệ Thông tin – ĐHQG TP.HCM', major: 'Khoa học dữ liệu', degree: 'Cử nhân Đại học', startYear: 2020, endYear: 2024 },
    experience: { position: 'Python AI Engineer', company: 'Tiki AI Lab', monthsAgoStart: 24, description: 'Phát triển chatbot tìm kiếm sản phẩm với Flask, Elasticsearch và LLM.' },
    project: { name: 'Trợ lý tìm việc JobNet Bot', description: 'Chatbot trích xuất filter bằng rule + LLaMA 3.3.', technologies: ['Python', 'Flask', 'MongoDB', 'Elasticsearch'] },
    language: { name: 'Tiếng Anh', level: 'IELTS 7.0' },
  },
  {
    email: 'candidate4@jobnet.local',
    fullName: 'Trần Ngọc Hân',
    phone: '0913000004',
    avatar: 'avatar/candidate-4.png',
    isVerified: true,
    bio: 'UI/UX Designer có tư duy sản phẩm tốt, am hiểu Design System và nghiên cứu hành vi người dùng.',
    skills: ['Figma', 'UI/UX', 'Design System', 'Prototype', 'Adobe XD'],
    desiredTitle: 'UI/UX Designer',
    desiredLevel: 'junior',
    desiredSalaryMin: 15000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Kiến trúc TP.HCM', major: 'Thiết kế đồ họa', degree: 'Cử nhân', startYear: 2020, endYear: 2024 },
    experience: { position: 'UI/UX Designer', company: 'Haravan Studio', monthsAgoStart: 15, description: 'Thiết kế giao diện Web/Mobile cho hệ thống bán hàng SME.' },
    project: { name: 'App Đặt Lịch Khám Bệnh', description: 'Design system 80+ components trên Figma.', technologies: ['Figma', 'UI/UX', 'Prototype'] },
    language: { name: 'Tiếng Anh', level: 'Giao tiếp tốt' },
  },
  {
    email: 'candidate5@jobnet.local',
    fullName: 'Đỗ Đức Thịnh',
    phone: '0913000005',
    avatar: 'avatar/candidate-5.png',
    isVerified: true,
    bio: 'Backend Java Developer có 2.5 năm kinh nghiệm với Spring Boot, microservices và PostgreSQL.',
    skills: ['Java', 'Spring', 'PostgreSQL', 'Docker', 'Redis'],
    desiredTitle: 'Java Spring Boot Developer',
    desiredLevel: 'middle',
    desiredSalaryMin: 24000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Công nghệ – ĐHQGHN', major: 'Kỹ thuật phần mềm', degree: 'Kỹ sư Đại học', startYear: 2019, endYear: 2023 },
    experience: { position: 'Java Backend Developer', company: 'FPT Software', monthsAgoStart: 30, description: 'Phát triển hệ thống ngân hàng lõi bằng Spring Boot & PostgreSQL.' },
    project: { name: 'Hệ thống Đối soát Giao dịch', description: 'Microservice Java Spring + Docker.', technologies: ['Java', 'Spring', 'PostgreSQL', 'Docker'] },
    language: { name: 'Tiếng Nhật', level: 'N3' },
  },
  {
    email: 'candidate6@jobnet.local',
    fullName: 'Bùi Phương Linh',
    phone: '0913000006',
    avatar: 'avatar/candidate-6.png',
    isVerified: true,
    bio: 'Chuyên viên Digital Marketing & SEO có kinh nghiệm quản trị nội dung và tối ưu quảng cáo.',
    skills: ['Marketing', 'SEO', 'Google Analytics', 'Content', 'Facebook Ads'],
    desiredTitle: 'Chuyên viên Digital Marketing & SEO',
    desiredLevel: 'junior',
    desiredSalaryMin: 13000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Kinh tế TP.HCM', major: 'Marketing', degree: 'Cử nhân Đại học', startYear: 2020, endYear: 2024 },
    experience: { position: 'Marketing Executive', company: 'Momo Digital Agency', monthsAgoStart: 16, description: 'Triển khai chiến dịch SEO tăng 180% organic traffic.' },
    project: { name: 'Chiến dịch SEO SME 2025', description: 'Top 3 Google hơn 40 từ khóa ngành phần mềm.', technologies: ['SEO', 'Google Analytics', 'Marketing'] },
    language: { name: 'Tiếng Anh', level: 'TOEIC 780' },
  },
  {
    email: 'candidate7@jobnet.local',
    fullName: 'Hoàng Gia Huy',
    phone: '0913000007',
    avatar: 'avatar/candidate-7.png',
    isVerified: true,
    bio: 'DevOps Engineer chuyên tự động hóa CI/CD, Docker, AWS và giám sát hệ thống ELK Stack.',
    skills: ['Docker', 'AWS', 'Linux', 'Kubernetes', 'Elasticsearch'],
    desiredTitle: 'DevOps / Cloud Engineer',
    desiredLevel: 'middle',
    desiredSalaryMin: 25000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Học viện Kỹ thuật Mật mã', major: 'An toàn thông tin', degree: 'Kỹ sư Đại học', startYear: 2019, endYear: 2024 },
    experience: { position: 'DevOps Engineer', company: 'Viettel Cloud', monthsAgoStart: 22, description: 'Quản trị cluster Kubernetes, Elasticsearch và GitHub Actions.' },
    project: { name: 'Tự động hóa Deploy Microservices', description: 'Zero-downtime deployment trên AWS EKS.', technologies: ['Docker', 'AWS', 'Kubernetes', 'Elasticsearch'] },
    course: { name: 'AWS Certified Solutions Architect', organization: 'Amazon Web Services' },
  },
  {
    email: 'candidate8@jobnet.local',
    fullName: 'Ngô Minh Tuấn',
    phone: '0913000008',
    isVerified: true,
    bio: 'Sinh viên năm cuối PTIT định hướng Fullstack TypeScript (Next.js + NestJS), học hỏi nhanh.',
    skills: ['TypeScript', 'React', 'Next.js', 'NestJS', 'MongoDB'],
    desiredTitle: 'Thực tập sinh Fullstack TypeScript',
    desiredLevel: 'intern',
    desiredSalaryMin: 5000000,
    desiredLocation: 'Đà Nẵng',
    education: { school: 'Đại học Bách Khoa Đà Nẵng', major: 'Công nghệ thông tin', degree: 'Kỹ sư', startYear: 2022, endYear: 2026 },
    project: { name: 'Website Quản lý Thư viện', description: 'Fullstack TypeScript với NestJS và Next.js.', technologies: ['TypeScript', 'React', 'NestJS', 'MongoDB'] },
    language: { name: 'Tiếng Anh', level: 'TOEIC 650' },
  },
  {
    email: 'candidate9@jobnet.local',
    fullName: 'Võ Thanh Tùng',
    phone: '0913000009',
    avatar: 'avatar/candidate-9.png',
    isVerified: true,
    bio: 'Mobile Developer với 2 năm phát triển ứng dụng Flutter & React Native cho mảng logistics.',
    skills: ['Flutter', 'React Native', 'TypeScript', 'REST API', 'Firebase'],
    desiredTitle: 'Mobile Developer (Flutter / React Native)',
    desiredLevel: 'middle',
    desiredSalaryMin: 20000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Khoa học Tự nhiên TP.HCM', major: 'Kỹ thuật phần mềm', degree: 'Cử nhân Đại học', startYear: 2019, endYear: 2023 },
    experience: { position: 'Flutter Developer', company: 'Giao Hàng Nhanh Tech', monthsAgoStart: 24, description: 'Phát triển app tài xế và đồng bộ vị trí thời gian thực.' },
    project: { name: 'App Quản lý Đơn Hàng SME', description: 'Cross-platform Flutter kết nối REST API.', technologies: ['Flutter', 'REST API', 'Firebase'] },
  },
  {
    email: 'candidate10@jobnet.local',
    fullName: 'Đinh Thị Hồng Nhung',
    phone: '0913000010',
    avatar: 'avatar/candidate-10.png',
    isVerified: true,
    bio: 'Chuyên viên Sales B2B có kỹ năng đàm phán và phát triển khách hàng doanh nghiệp SME.',
    skills: ['Sales B2B', 'CRM', 'Đàm phán', 'Excel', 'Telesales'],
    desiredTitle: 'Chuyên viên Phát triển Kinh doanh B2B',
    desiredLevel: 'junior',
    desiredSalaryMin: 12000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Ngoại thương Cơ sở II', major: 'Kinh tế đối ngoại', degree: 'Cử nhân', startYear: 2020, endYear: 2024 },
    experience: { position: 'B2B Sales Executive', company: 'KiotViet', monthsAgoStart: 14, description: 'Tư vấn phần mềm bán hàng cho hơn 120 cửa hàng & doanh nghiệp SME.' },
    language: { name: 'Tiếng Anh', level: 'TOEIC 720' },
  },
  {
    email: 'candidate11@jobnet.local',
    fullName: 'Nguyễn Bảo Khánh',
    phone: '0913000011',
    isVerified: true,
    bio: 'QA Automation Tester thành thạo Playwright, API Testing và kiểm thử hiệu năng.',
    skills: ['QA', 'Playwright', 'TypeScript', 'API Testing', 'Postman'],
    desiredTitle: 'QA / Automation Tester',
    desiredLevel: 'junior',
    desiredSalaryMin: 14000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Kinh tế Quốc dân', major: 'Hệ thống thông tin quản lý', degree: 'Cử nhân Đại học', startYear: 2020, endYear: 2024 },
    experience: { position: 'QA Tester', company: 'MISA JSC', monthsAgoStart: 12, description: 'Viết test case và script Playwright cho sản phẩm kế toán web.' },
    project: { name: 'Bộ test E2E Thương mại điện tử', description: '80+ kịch bản tự động trên Playwright.', technologies: ['Playwright', 'TypeScript', 'QA'] },
  },
  {
    email: 'candidate12@jobnet.local',
    fullName: 'Trương Quang Vinh',
    phone: '0913000012',
    avatar: 'avatar/candidate-12.png',
    isVerified: false,
    bio: 'Backend Developer yêu thích NestJS, TypeScript và xây dựng API chuẩn Swagger.',
    skills: ['TypeScript', 'NestJS', 'MongoDB', 'NodeJS'],
    desiredTitle: 'Backend Developer (NestJS)',
    desiredLevel: 'junior',
    desiredSalaryMin: 16000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Giao thông Vận tải', major: 'Công nghệ thông tin', degree: 'Kỹ sư Đại học', startYear: 2020, endYear: 2024 },
    experience: { position: 'Node.js Developer', company: 'Rikkeisoft', monthsAgoStart: 13, description: 'Phát triển backend NestJS cho dự án tuyển dụng và thương mại điện tử.' },
    project: { name: 'API Quản lý Kho hàng', description: 'NestJS + Mongoose + JWT Auth.', technologies: ['TypeScript', 'NestJS', 'MongoDB'] },
  },
  {
    email: 'candidate13@jobnet.local',
    fullName: 'Phan Thị Thu Hà',
    phone: '0913000013',
    isVerified: true,
    bio: 'Data Analyst thành thạo Python, SQL, PowerBI và phân tích xu hướng thị trường lao động.',
    skills: ['Python', 'SQL', 'Excel', 'PowerBI', 'MongoDB'],
    desiredTitle: 'Data Analyst / Business Intelligence',
    desiredLevel: 'junior',
    desiredSalaryMin: 14000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Học viện Tài chính', major: 'Tin học tài chính', degree: 'Cử nhân', startYear: 2020, endYear: 2024 },
    experience: { position: 'Junior Data Analyst', company: 'Base.vn', monthsAgoStart: 11, description: 'Xây dựng dashboard phân tích hành vi khách hàng và doanh thu.' },
    project: { name: 'Phân tích Lương Thị trường IT', description: 'Tổng hợp trung bình, trung vị từ dữ liệu Scrapy.', technologies: ['Python', 'MongoDB', 'PowerBI'] },
  },
  {
    email: 'candidate14@jobnet.local',
    fullName: 'Lý Quốc Đạt',
    phone: '0913000014',
    avatar: 'avatar/candidate-14.png',
    isVerified: true,
    bio: 'Fullstack Developer làm việc tốt cả Next.js frontend lẫn NestJS backend, sẵn sàng làm remote.',
    skills: ['TypeScript', 'Next.js', 'React', 'NestJS', 'MongoDB', 'Docker'],
    desiredTitle: 'Fullstack TypeScript Developer',
    desiredLevel: 'middle',
    desiredSalaryMin: 22000000,
    desiredLocation: 'Đà Nẵng',
    education: { school: 'Đại học Sư phạm Kỹ thuật TP.HCM', major: 'Công nghệ thông tin', degree: 'Kỹ sư Đại học', startYear: 2019, endYear: 2023 },
    experience: { position: 'Fullstack Developer', company: 'Enouvo IT Solutions', monthsAgoStart: 26, description: 'Xây dựng nền tảng SaaS với Next.js, Ant Design và NestJS.' },
    project: { name: 'Hệ thống Quản lý Phòng khám', description: 'Đặt lịch, xuất hóa đơn PDF và báo cáo.', technologies: ['Next.js', 'NestJS', 'TypeScript', 'Docker'] },
  },
  {
    email: 'candidate15@jobnet.local',
    fullName: 'Nguyễn Minh Châu',
    phone: '0913000015',
    isVerified: true,
    bio: 'Content Creator & SEO Copywriter có kinh nghiệm viết bài chuẩn SEO cho website công nghệ.',
    skills: ['Content', 'SEO', 'Marketing', 'Canva'],
    desiredTitle: 'Content Marketing / SEO Specialist',
    desiredLevel: 'junior',
    desiredSalaryMin: 10000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Học viện Báo chí và Tuyên truyền', major: 'Truyền thông đại chúng', degree: 'Cử nhân', startYear: 2020, endYear: 2024 },
    experience: { position: 'Content Executive', company: 'Sapoweb', monthsAgoStart: 10, description: 'Viết bài blog SEO và quản lý fanpage B2B.' },
  },
  {
    email: 'candidate16@jobnet.local',
    fullName: 'Cao Đức Mạnh',
    phone: '0913000016',
    isVerified: false,
    bio: 'PHP / Laravel Developer với 2 năm kinh nghiệm xây dựng website doanh nghiệp và API.',
    skills: ['PHP', 'Laravel', 'MySQL', 'Docker', 'JavaScript'],
    desiredTitle: 'PHP Laravel Developer',
    desiredLevel: 'middle',
    desiredSalaryMin: 18000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Mỏ – Địa chất', major: 'Công nghệ thông tin', degree: 'Kỹ sư', startYear: 2019, endYear: 2023 },
    experience: { position: 'PHP Developer', company: 'Bizfly Tech', monthsAgoStart: 22, description: 'Bảo trì hệ thống CRM trên Laravel và MySQL.' },
  },
  {
    email: 'candidate17@jobnet.local',
    fullName: 'Tạ Ngọc Bích',
    phone: '0913000017',
    avatar: 'avatar/candidate-17.png',
    isVerified: true,
    bio: 'Product Owner / Business Analyst kết nối đội kỹ thuật và nhu cầu doanh nghiệp SME.',
    skills: ['Business Analysis', 'Figma', 'SQL', 'Agile', 'Scrum'],
    desiredTitle: 'IT Business Analyst',
    desiredLevel: 'middle',
    desiredSalaryMin: 20000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Ngoại thương', major: 'Thương mại điện tử', degree: 'Cử nhân Đại học', startYear: 2019, endYear: 2023 },
    experience: { position: 'Business Analyst', company: 'CMC Global', monthsAgoStart: 24, description: 'Viết SRS, thiết kế wireframe Figma và phối hợp dev/QA.' },
  },
  {
    email: 'candidate18@jobnet.local',
    fullName: 'Huỳnh Tấn Phát',
    phone: '0913000018',
    isVerified: true,
    bio: 'Sinh viên năm 3 CNTT mong muốn tìm vị trí thực tập Backend hoặc Python AI.',
    skills: ['Python', 'Flask', 'MongoDB', 'Git'],
    desiredTitle: 'Thực tập sinh Python / Backend',
    desiredLevel: 'intern',
    desiredSalaryMin: 4500000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Tôn Đức Thắng', major: 'Khoa học máy tính', degree: 'Cử nhân', startYear: 2023, endYear: 2027 },
    project: { name: 'Scraper Tin Tuyển Dụng', description: 'Thu thập dữ liệu công khai bằng Python Scrapy.', technologies: ['Python', 'Scrapy', 'MongoDB'] },
  },
  {
    email: 'candidate19@jobnet.local',
    fullName: 'Dương Hải Yến',
    phone: '0913000019',
    isVerified: true,
    bio: 'Nhân viên Chăm sóc khách hàng & Telesales B2B giàu kinh nghiệm hỗ trợ khách hàng SME.',
    skills: ['Sales B2B', 'Telesales', 'CRM', 'Giao tiếp'],
    desiredTitle: 'Chuyên viên Tư vấn Khách hàng B2B',
    desiredLevel: 'junior',
    desiredSalaryMin: 11000000,
    desiredLocation: 'Hà Nội',
    education: { school: 'Đại học Thương mại', major: 'Quản trị kinh doanh', degree: 'Cử nhân', startYear: 2020, endYear: 2024 },
    experience: { position: 'Customer Success', company: 'Nhanh.vn', monthsAgoStart: 15, description: 'Onboarding và hỗ trợ hơn 200 shop sử dụng phần mềm.' },
  },
  {
    email: 'candidate20@jobnet.local',
    fullName: 'Nguyễn Trọng Nghĩa',
    phone: '0913000020',
    avatar: 'avatar/candidate-20.png',
    isVerified: true,
    bio: 'Senior Frontend Architect chuyên React, Next.js SSR, tối ưu Core Web Vitals và TypeScript.',
    skills: ['TypeScript', 'React', 'Next.js', 'Ant Design', 'Elasticsearch'],
    desiredTitle: 'Senior Frontend Developer (Next.js)',
    desiredLevel: 'senior',
    desiredSalaryMin: 30000000,
    desiredLocation: 'Hồ Chí Minh',
    education: { school: 'Đại học Bách Khoa TP.HCM', major: 'Khoa học máy tính', degree: 'Kỹ sư Đại học', startYear: 2017, endYear: 2021 },
    experience: { position: 'Senior Frontend Engineer', company: 'VNG Corporation', monthsAgoStart: 42, description: 'Xây dựng hệ thống Next.js SSR tối ưu SEO cho trang tuyển dụng.' },
    project: { name: 'Job Portal Design System', description: 'Thư viện UI React + TypeScript.', technologies: ['React', 'Next.js', 'TypeScript', 'Ant Design'] },
    language: { name: 'Tiếng Anh', level: 'IELTS 7.0' },
  },
];

async function seed() {
  loadEnvFile();
  const mongoUri =
    process.env.MONGO_URI || 'mongodb://admin:change_me@localhost:27017/jobnet?authSource=admin';

  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB for seeding...');

  const UserModel = mongoose.model(User.name, UserSchema);
  const CategoryModel = mongoose.model(Category.name, CategorySchema);
  const CompanyModel = mongoose.model(Company.name, CompanySchema);
  const JobModel = mongoose.model(Job.name, JobSchema);
  const PackageModel = mongoose.model(PremiumPackage.name, PremiumPackageSchema);
  const RecruiterPremiumModel = mongoose.model(RecruiterPremium.name, RecruiterPremiumSchema);
  const EducationModel = mongoose.model(Education.name, EducationSchema);
  const WorkExperienceModel = mongoose.model(WorkExperience.name, WorkExperienceSchema);
  const ProjectModel = mongoose.model(Project.name, ProjectSchema);
  const LanguageModel = mongoose.model(Language.name, LanguageSchema);
  const CourseModel = mongoose.model(Course.name, CourseSchema);
  const ApplicationModel = mongoose.model(Application.name, ApplicationSchema);
  const JobLikeModel = mongoose.model(JobLike.name, JobLikeSchema);
  const CompanyFollowModel = mongoose.model(CompanyFollow.name, CompanyFollowSchema);

  const defaultPasswordHash = await bcrypt.hash('123456', 10);

  // 1. Tài khoản gốc (Admin, Employer chính, Candidate chính)
  const adminUser = await UserModel.findOneAndUpdate(
    { email: 'admin@jobnet.local' },
    {
      $setOnInsert: {
        email: 'admin@jobnet.local',
        password: defaultPasswordHash,
        role: Role.Admin,
        fullName: 'Quản trị viên JobNet',
        isActive: true,
        isVerified: true,
      },
    },
    { upsert: true, new: true },
  );

  const employerUser = await UserModel.findOneAndUpdate(
    { email: 'employer@jobnet.local' },
    {
      $setOnInsert: {
        email: 'employer@jobnet.local',
        password: defaultPasswordHash,
        role: Role.Employer,
        fullName: 'Nguyễn Mạnh Tuấn (NTD)',
        phone: '0901234567',
        isActive: true,
        isVerified: true,
      },
    },
    { upsert: true, new: true },
  );

  const candidateUser = await UserModel.findOneAndUpdate(
    { email: 'candidate@jobnet.local' },
    {
      $setOnInsert: {
        email: 'candidate@jobnet.local',
        password: defaultPasswordHash,
        role: Role.Candidate,
        fullName: 'Nguyễn Duy Hà (Ứng viên)',
        phone: '0912345678',
        bio: 'Sinh viên năm cuối CNTT đam mê xây dựng hệ thống Web, Backend NestJS và ứng dụng AI.',
        skills: ['TypeScript', 'NestJS', 'React', 'Next.js', 'MongoDB', 'Python'],
        desiredTitle: 'Backend / Fullstack Developer',
        desiredLevel: 'junior',
        desiredSalaryMin: 15000000,
        desiredLocation: 'Hà Nội',
        cvTemplate: 'modern',
        isActive: true,
        isVerified: true,
      },
    },
    { upsert: true, new: true },
  );

  // 2. Danh mục việc làm
  const categoriesData = [
    {
      name: 'Công nghệ thông tin',
      slug: 'cong-nghe-thong-tin',
      description: 'Lập trình phần mềm, AI, dữ liệu và hạ tầng mạng',
    },
    {
      name: 'Marketing & Truyền thông',
      slug: 'marketing-truyen-thong',
      description: 'Digital Marketing, Content, SEO và truyền thông thương hiệu',
    },
    {
      name: 'Kinh doanh / Bán hàng',
      slug: 'kinh-doanh-ban-hang',
      description: 'Phát triển thị trường, tư vấn giải pháp và chăm sóc khách hàng',
    },
    {
      name: 'Thiết kế UI/UX',
      slug: 'thiet-ke-ui-ux',
      description: 'Thiết kế giao diện sản phẩm số, trải nghiệm người dùng',
    },
  ];

  const categoryMap = new Map<string, mongoose.Types.ObjectId>();
  for (const cat of categoriesData) {
    const doc = await CategoryModel.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true },
    );
    categoryMap.set(doc.slug, doc._id);
  }
  const itCategoryId = categoryMap.get('cong-nghe-thong-tin')!;

  // 3. Gói dịch vụ Premium
  const packagesData = [
    {
      name: 'Gói Cơ Bản SME',
      price: 299000,
      durationDays: 30,
      postLimit: 5,
      allowCandidateSuggestion: false,
      allowCustomWeights: false,
      features: ['Đăng tối đa 5 tin/tháng', 'Hiển thị nhãn Xác thực SME'],
    },
    {
      name: 'Gói Tăng Tốc Tuyển Dụng',
      price: 699000,
      durationDays: 30,
      postLimit: 15,
      allowCandidateSuggestion: true,
      allowCustomWeights: false,
      features: ['Đăng tối đa 15 tin/tháng', 'Mở khóa Gợi ý ứng viên thông minh (105đ)'],
    },
    {
      name: 'Gói Doanh Nghiệp Pro',
      price: 1499000,
      durationDays: 90,
      postLimit: 50,
      allowCandidateSuggestion: true,
      allowCustomWeights: true,
      features: [
        'Đăng tối đa 50 tin trong 90 ngày',
        'Ưu tiên hiển thị & Gợi ý ứng viên AI',
        'Tùy chỉnh đầu điểm 9 tiêu chí chấm điểm ứng viên',
      ],
    },
  ];

  const seededPackages: Array<{ _id: mongoose.Types.ObjectId; durationDays: number; postLimit: number }> = [];
  for (const pkg of packagesData) {
    const { allowCandidateSuggestion, allowCustomWeights, features, ...insertOnly } = pkg;
    const doc = await PackageModel.findOneAndUpdate(
      { name: pkg.name },
      {
        $setOnInsert: insertOnly,
        $set: { allowCandidateSuggestion, allowCustomWeights, features },
      },
      { upsert: true, new: true },
    );
    seededPackages.push({
      _id: doc._id,
      durationDays: doc.durationDays || 30,
      postLimit: doc.postLimit || 15,
    });
  }
  const growthPackage = seededPackages[1] || seededPackages[0];

  // 4. Công ty & tin tuyển dụng của employer mặc định
  const mainCompany = await CompanyModel.findOneAndUpdate(
    { user: employerUser._id },
    {
      $setOnInsert: {
        user: employerUser._id,
        name: 'Công ty TNHH Giải pháp Số SME Việt',
        description: 'Doanh nghiệp SME xây dựng các nền tảng web, thương mại điện tử và AI.',
        address: 'Hà Nội',
        website: 'https://smeviet.example.com',
        size: '20-50 nhân viên',
        industry: 'Công nghệ thông tin',
      },
    },
    { upsert: true, new: true },
  );

  const deadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const mainJobs = [
    {
      company: mainCompany._id,
      category: itCategoryId,
      title: 'Backend Developer (NestJS / TypeScript)',
      description:
        '- Thiết kế và phát triển RESTful API cho nền tảng tuyển dụng trực tuyến bằng NestJS và TypeScript.\n- Làm việc với MongoDB (Mongoose), tối ưu truy vấn, phân quyền JWT/RBAC và tích hợp tìm kiếm Elasticsearch.\n- Tích hợp các dịch vụ bên thứ ba: cổng thanh toán VNPay, gửi email SMTP và lưu trữ file MinIO/S3.\n- Phối hợp team Frontend (Next.js) và Chatbot AI (Flask), viết unit test và tham gia code review.',
      benefits:
        '- Mức lương: 13 – 22 triệu VNĐ/tháng (Gross) tùy kinh nghiệm.\n- Làm việc Hybrid linh hoạt, hỗ trợ ăn trưa và gửi xe miễn phí.\n- Thưởng tháng 13, thưởng dự án và xét tăng lương định kỳ 2 lần/năm.\n- Đóng BHXH đầy đủ sau thử việc, nghỉ phép 12 ngày/năm.',
      requirements:
        '- Từ 1–2 năm kinh nghiệm Backend Node.js (ưu tiên NestJS hoặc Express + TypeScript).\n- Thành thạo MongoDB hoặc PostgreSQL, nắm vững thiết kế RESTful API và bảo mật cơ bản.\n- Biết sử dụng Git, Docker cơ bản và đọc hiểu tài liệu kỹ thuật tiếng Anh.\n- Điểm cộng: Từng làm việc với Elasticsearch, Redis hoặc thanh toán trực tuyến.',
      skills: ['TypeScript', 'NestJS', 'MongoDB', 'Docker'],
      location: 'Hà Nội',
      workMode: 'hybrid',
      level: 'junior',
      education: 'Đại học',
      salaryMin: 13000000,
      salaryMax: 22000000,
      deadline,
      status: JobStatus.Approved,
    },
    {
      company: mainCompany._id,
      category: itCategoryId,
      title: 'Frontend Developer (Next.js / React)',
      description:
        '- Phát triển giao diện người dùng (UI) cho các phân hệ Ứng viên, Nhà tuyển dụng và Admin bằng Next.js (App Router), React và TypeScript.\n- Tích hợp RESTful API với TanStack Query/Axios, quản lý trạng thái và tối ưu hiệu năng hiển thị (Core Web Vitals, SEO).\n- Phối hợp cùng UI/UX Designer chuyển đổi bản thiết kế Figma thành component tái sử dụng chuẩn Responsive.\n- Kiểm thử chéo trình duyệt, sửa lỗi giao diện và duy trì chất lượng code sạch.',
      benefits:
        '- Mức lương: 12 – 20 triệu VNĐ/tháng (tùy năng lực).\n- Review lương 2 lần/năm, thưởng lễ Tết và lương tháng 13.\n- Đóng bảo hiểm đầy đủ theo luật lao động, trang bị màn hình phụ làm việc.\n- Thời gian làm việc: Thứ 2 – Thứ 6 (08:30 – 17:30).',
      requirements:
        '- Từ 1 năm kinh nghiệm thực tế với ReactJS/Next.js và TypeScript.\n- Nắm vững HTML5, CSS3, Responsive Design và sử dụng tốt thư viện UI (Ant Design / Tailwind CSS).\n- Hiểu cách tối ưu render, xử lý form validation và làm việc với Git/RESTful API.\n- Điểm cộng: Biết Redux Toolkit, TanStack Query hoặc có sản phẩm demo/GitHub.',
      skills: ['React', 'Next.js', 'TypeScript', 'Ant Design'],
      location: 'Hà Nội',
      workMode: 'onsite',
      level: 'junior',
      education: 'Cao đẳng / Đại học',
      salaryMin: 12000000,
      salaryMax: 20000000,
      deadline,
      status: JobStatus.Approved,
    },
    {
      company: mainCompany._id,
      category: itCategoryId,
      title: 'Python AI / Data Engineer (Chờ duyệt)',
      description:
        '- Phát triển và tối ưu dịch vụ Chatbot AI hỗ trợ tìm việc (Python Flask + Groq LLM / RAG).\n- Xây dựng, vận hành pipeline thu thập dữ liệu (Scrapy) và tổng hợp báo cáo thị trường tuyển dụng định kỳ.\n- Làm sạch, chuẩn hóa dữ liệu lưu trữ trên MongoDB và đánh giá độ chính xác của mô hình gợi ý.\n- Phối hợp cùng team Backend NestJS tích hợp API ổn định và bảo mật.',
      benefits:
        '- Mức lương: 18 – 30 triệu VNĐ/tháng.\n- Làm việc Remote 100%, môi trường R&D cởi mở.\n- Tài trợ khóa học chuyên sâu về AI/NLP và chi phí API phục vụ nghiên cứu.\n- Lương tháng 13, thưởng hiệu suất theo quý.',
      requirements:
        '- Từ 1.5–3 năm kinh nghiệm lập trình Python (Flask/FastAPI) và xử lý dữ liệu.\n- Thành thạo MongoDB/SQL, có kinh nghiệm thu thập dữ liệu (Scrapy/BeautifulSoup) hoặc làm việc với LLM API.\n- Tư duy logic tốt, chủ động nghiên cứu và cập nhật công nghệ mới.',
      skills: ['Python', 'Flask', 'Scrapy', 'MongoDB'],
      location: 'Hồ Chí Minh',
      workMode: 'remote',
      level: 'middle',
      education: 'Đại học',
      salaryMin: 18000000,
      salaryMax: 30000000,
      deadline,
      status: JobStatus.Pending,
    },
  ];

  const allSeededJobs: Array<{ _id: mongoose.Types.ObjectId; status: string; company: mongoose.Types.ObjectId }> = [];
  for (const job of mainJobs) {
    const { status, company, title, ...contentFields } = job;
    const doc = await JobModel.findOneAndUpdate(
      { company, title },
      {
        $set: contentFields,
        $setOnInsert: { company, title, status },
      },
      { upsert: true, new: true },
    );
    allSeededJobs.push({ _id: doc._id, status: doc.status, company: doc.company });
  }

  // Kích hoạt gói Premium cho employer chính để test gợi ý ứng viên ngay
  await RecruiterPremiumModel.findOneAndUpdate(
    { paymentRef: 'SEED-PREMIUM-MAIN' },
    {
      $setOnInsert: {
        company: mainCompany._id,
        package: growthPackage._id,
        startAt: new Date(),
        endAt: new Date(Date.now() + growthPackage.durationDays * 86400000),
        remainingPosts: growthPackage.postLimit,
        paymentRef: 'SEED-PREMIUM-MAIN',
        paymentStatus: 'success',
      },
    },
    { upsert: true, new: true },
  );

  // 5. Thêm Nhà tuyển dụng mẫu (employer1 -> employer29) + Công ty + Tin tuyển dụng
  const allCompanies: mongoose.Types.ObjectId[] = [mainCompany._id];
  for (let idx = 0; idx < ALL_EXTRA_EMPLOYERS.length; idx += 1) {
    const spec = ALL_EXTRA_EMPLOYERS[idx];
    const empUser = await UserModel.findOneAndUpdate(
      { email: spec.email },
      {
        $setOnInsert: {
          email: spec.email,
          password: defaultPasswordHash,
          role: Role.Employer,
          fullName: spec.fullName,
          phone: spec.phone,
          isActive: true,
          isVerified: true,
        },
      },
      { upsert: true, new: true },
    );

    const compDoc = await CompanyModel.findOneAndUpdate(
      { user: empUser._id },
      { $setOnInsert: { user: empUser._id, ...spec.company } },
      { upsert: true, new: true },
    );
    allCompanies.push(compDoc._id);

    if (spec.hasPremium) {
      const ref = `SEED-PREMIUM-EMP-${idx + 1}`;
      await RecruiterPremiumModel.findOneAndUpdate(
        { paymentRef: ref },
        {
          $setOnInsert: {
            company: compDoc._id,
            package: growthPackage._id,
            startAt: new Date(),
            endAt: new Date(Date.now() + growthPackage.durationDays * 86400000),
            remainingPosts: growthPackage.postLimit,
            paymentRef: ref,
            paymentStatus: 'success',
          },
        },
        { upsert: true, new: true },
      );
    }

    for (let jIdx = 0; jIdx < spec.jobs.length; jIdx += 1) {
      const j = spec.jobs[jIdx];
      const variedDeadline = new Date(
        Date.now() + (5 + ((idx * 3 + jIdx * 7) % 40)) * 24 * 60 * 60 * 1000,
      );
      const jobDoc = await JobModel.findOneAndUpdate(
        { company: compDoc._id, title: j.title },
        {
          $set: {
            category: categoryMap.get(j.categorySlug) || itCategoryId,
            description: j.description,
            requirements: j.requirements,
            benefits: j.benefits,
            skills: j.skills,
            location: j.location,
            workMode: j.workMode,
            level: j.level,
            education: j.education,
            salaryMin: j.salaryMin,
            salaryMax: j.salaryMax,
            deadline: variedDeadline,
          },
          $setOnInsert: {
            company: compDoc._id,
            title: j.title,
            status: j.status,
          },
        },
        { upsert: true, new: true },
      );
      allSeededJobs.push({ _id: jobDoc._id, status: jobDoc.status, company: jobDoc.company });
    }
  }

  // 6. Hồ sơ CV mẫu cho candidate chính
  await EducationModel.findOneAndUpdate(
    { user: candidateUser._id, school: 'Học viện Công nghệ Bưu chính Viễn thông' },
    {
      $setOnInsert: {
        user: candidateUser._id,
        school: 'Học viện Công nghệ Bưu chính Viễn thông',
        major: 'Công nghệ thông tin',
        degree: 'Kỹ sư',
        startDate: new Date('2022-09-01'),
        endDate: new Date('2026-06-30'),
      },
    },
    { upsert: true, new: true },
  );
  await WorkExperienceModel.findOneAndUpdate(
    { user: candidateUser._id, position: 'Backend Developer Intern' },
    {
      $setOnInsert: {
        user: candidateUser._id,
        position: 'Backend Developer Intern',
        company: 'Công ty Công nghệ PTIT Tech',
        startDate: new Date('2025-06-01'),
        endDate: new Date('2025-09-30'),
        description: 'Phát triển REST API bằng NestJS, TypeScript và MongoDB.',
      },
    },
    { upsert: true, new: true },
  );
  await ProjectModel.findOneAndUpdate(
    { user: candidateUser._id, name: 'JobNet – Hệ thống hỗ trợ tìm kiếm việc làm' },
    {
      $setOnInsert: {
        user: candidateUser._id,
        name: 'JobNet – Hệ thống hỗ trợ tìm kiếm việc làm',
        description: 'Nền tảng tuyển dụng SME tích hợp Elasticsearch, Chatbot Groq và Scrapy.',
        technologies: ['NestJS', 'Next.js', 'MongoDB', 'Elasticsearch', 'Flask'],
      },
    },
    { upsert: true, new: true },
  );

  // Dọn các giá trị avatar giả chưa có file thật từ các lần seed trước
  await UserModel.updateMany(
    { avatar: { $regex: '^avatar/candidate-' } },
    { $unset: { avatar: 1 } },
  );

  // 7. Thêm 20 Ứng viên mẫu (candidate1 -> candidate20) kèm Education, Experience, Project, Language
  const approvedJobs = allSeededJobs.filter((j) => j.status === JobStatus.Approved);
  const seededCandidates: mongoose.Types.ObjectId[] = [candidateUser._id];

  for (let i = 0; i < EXTRA_CANDIDATES.length; i += 1) {
    const spec = EXTRA_CANDIDATES[i];
    const candDoc = await UserModel.findOneAndUpdate(
      { email: spec.email },
      {
        $setOnInsert: {
          email: spec.email,
          password: defaultPasswordHash,
          role: Role.Candidate,
          fullName: spec.fullName,
          phone: spec.phone,
          bio: spec.bio,
          skills: spec.skills,
          desiredTitle: spec.desiredTitle,
          desiredLevel: spec.desiredLevel,
          desiredSalaryMin: spec.desiredSalaryMin,
          desiredLocation: spec.desiredLocation,
          cvTemplate: i % 3 === 0 ? 'modern' : i % 3 === 1 ? 'classic' : 'minimal',
          isActive: true,
          isVerified: spec.isVerified,
        },
      },
      { upsert: true, new: true },
    );
    seededCandidates.push(candDoc._id);

    await EducationModel.findOneAndUpdate(
      { user: candDoc._id, school: spec.education.school },
      {
        $setOnInsert: {
          user: candDoc._id,
          school: spec.education.school,
          major: spec.education.major,
          degree: spec.education.degree,
          startDate: new Date(`${spec.education.startYear}-09-01`),
          endDate: new Date(`${spec.education.endYear}-06-30`),
        },
      },
      { upsert: true, new: true },
    );

    if (spec.experience) {
      const start = new Date(Date.now() - spec.experience.monthsAgoStart * 30 * 86400000);
      const end = spec.experience.monthsAgoEnd
        ? new Date(Date.now() - spec.experience.monthsAgoEnd * 30 * 86400000)
        : undefined;
      await WorkExperienceModel.findOneAndUpdate(
        { user: candDoc._id, position: spec.experience.position },
        {
          $setOnInsert: {
            user: candDoc._id,
            position: spec.experience.position,
            company: spec.experience.company,
            startDate: start,
            ...(end ? { endDate: end } : {}),
            description: spec.experience.description,
          },
        },
        { upsert: true, new: true },
      );
    }

    if (spec.project) {
      await ProjectModel.findOneAndUpdate(
        { user: candDoc._id, name: spec.project.name },
        {
          $setOnInsert: {
            user: candDoc._id,
            name: spec.project.name,
            description: spec.project.description,
            technologies: spec.project.technologies,
          },
        },
        { upsert: true, new: true },
      );
    }

    if (spec.language) {
      await LanguageModel.findOneAndUpdate(
        { user: candDoc._id, name: spec.language.name },
        { $setOnInsert: { user: candDoc._id, ...spec.language } },
        { upsert: true, new: true },
      );
    }

    if (spec.course) {
      await CourseModel.findOneAndUpdate(
        { user: candDoc._id, name: spec.course.name },
        {
          $setOnInsert: {
            user: candDoc._id,
            name: spec.course.name,
            organization: spec.course.organization,
            date: new Date('2025-03-15'),
          },
        },
        { upsert: true, new: true },
      );
    }

    // Tạo tương tác mẫu: ứng tuyển, lưu tin, theo dõi công ty
    if (approvedJobs.length > 0) {
      const targetJob = approvedJobs[i % approvedJobs.length];
      const statuses = [
        ApplicationStatus.Applied,
        ApplicationStatus.Contacted,
        ApplicationStatus.Interview,
        ApplicationStatus.Hired,
      ];
      await ApplicationModel.findOneAndUpdate(
        { job: targetJob._id, user: candDoc._id },
        {
          $setOnInsert: {
            job: targetJob._id,
            user: candDoc._id,
            coverLetter: `Xin chào quý công ty, tôi rất quan tâm tới vị trí này và mong muốn được đóng góp.`,
            status: statuses[i % statuses.length],
            appliedAt: new Date(Date.now() - (i + 1) * 86400000),
          },
        },
        { upsert: true, new: true },
      );

      const savedJob = approvedJobs[(i + 2) % approvedJobs.length];
      await JobLikeModel.findOneAndUpdate(
        { user: candDoc._id, job: savedJob._id },
        { $setOnInsert: { user: candDoc._id, job: savedJob._id } },
        { upsert: true, new: true },
      );
    }

    if (allCompanies.length > 0) {
      const targetCompany = allCompanies[i % allCompanies.length];
      await CompanyFollowModel.findOneAndUpdate(
        { user: candDoc._id, company: targetCompany },
        { $setOnInsert: { user: candDoc._id, company: targetCompany } },
        { upsert: true, new: true },
      );
    }
  }

  console.log('Seed completed:', {
    admin: adminUser.email,
    employers: 1 + ALL_EXTRA_EMPLOYERS.length,
    companies: allCompanies.length,
    jobs: allSeededJobs.length,
    candidates: seededCandidates.length,
    categories: categoryMap.size,
    packages: seededPackages.length,
  });

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
