'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, Card, Input, Popconfirm, Space, Tag, message, type InputRef } from 'antd';
import { DeleteOutlined, PlusOutlined, RobotOutlined, SendOutlined, UserOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import JobCardItem from '@/components/common/JobCardItem';
import ChatFormattedText from '@/components/common/ChatFormattedText';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { chatbotService, type ChatTurn } from '@/services/chatbot.service';
import type { RootState } from '@/store';
import type { Job } from '@/types';

interface MessageBlock extends ChatTurn {
  jobs?: Job[];
}

export default function ChatbotPage() {
  const { lang, tr } = useLanguage();
  const samplePrompts = [
    tr(
      'Tìm việc Junior NestJS hoặc TypeScript tại Hà Nội lương từ 15 triệu',
      'Junior NestJS or TypeScript jobs in Hanoi from 15M VND',
    ),
    tr('Có việc làm React / Next.js làm remote không?', 'Any remote React / Next.js positions?'),
    tr('Tìm việc Python dữ liệu hoặc AI tại Hồ Chí Minh', 'Python data or AI jobs in Ho Chi Minh City'),
    tr(
      'Mức lương trung bình và kỹ năng IT nào đang được tuyển nhiều?',
      'What are the average IT salaries and most in-demand skills?',
    ),
  ];
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<MessageBlock[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<InputRef>(null);
  const accessToken = useSelector((state: RootState) => state.auth.accessToken);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    chatbotService
      .getHistory()
      .then((res) => {
        if (!cancelled && res.items?.length) {
          setMessages(
            res.items.map((item) => ({
              role: item.role,
              content: item.content,
              jobs: item.jobs || [],
            })),
          );
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  const greetingMessage: MessageBlock = {
    role: 'assistant',
    content: tr(
      'Xin chào! Tôi là trợ lý AI của JobNet (LLaMA 3.3 – Groq). Bạn hãy mô tả công việc, kỹ năng, địa điểm hoặc mức lương mong muốn bằng câu tự nhiên nhé!',
      'Hello! I am JobNet AI Assistant (LLaMA 3.3 – Groq). Describe the role, skills, location, or desired salary in natural language!',
    ),
  };

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const historyPayload: ChatTurn[] = [greetingMessage, ...messages].map((m) => ({
      role: m.role,
      content: m.content,
    }));
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');

    try {
      setLoading(true);
      const res = await chatbotService.chat(trimmed, historyPayload, lang);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          jobs: res.jobs || [],
        },
      ]);
    } catch (err) {
      const errMsg = getErrorMessage(
        err,
        tr('Không thể kết nối tới dịch vụ Chatbot', 'Cannot connect to Chatbot service'),
      );
      message.error(errMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: tr(
            `Xin lỗi, hiện không thể xử lý yêu cầu (${errMsg}). Bạn vui lòng thử lại sau giây lát nhé.`,
            `Sorry, could not process your request (${errMsg}). Please try again shortly.`,
          ),
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  return (
    <div
      className="container section"
      style={{
        height: 'calc(100vh - 72px)',
        maxHeight: 'calc(100vh - 72px)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        paddingTop: 20,
        paddingBottom: 20,
      }}
    >
      <div className="section__head" style={{ flexShrink: 0, marginBottom: 14 }}>
        <div>
          <h1 className="section__title">
            <RobotOutlined style={{ color: '#2563eb' }} /> {tr('Trợ lý AI hỗ trợ tìm việc', 'AI Job Search Assistant')}
          </h1>
          <p className="section__subtitle">
            {tr(
              'Kết hợp phân tích quy tắc tiếng Việt và mô hình LLaMA 3.3 70B qua Groq API trên dữ liệu việc làm thực tế',
              'Combining Vietnamese rule extraction and LLaMA 3.3 70B via Groq API over live job listings',
            )}
          </p>
        </div>
        <Space size={8}>
          {messages.length > 0 && (
            <Button
              icon={<PlusOutlined />}
              size="small"
              onClick={() => {
                setMessages([]);
                message.info(tr('Đã bắt đầu cuộc trò chuyện mới', 'Started a new conversation'));
              }}
            >
              {tr('Cuộc trò chuyện mới', 'New chat')}
            </Button>
          )}
          {accessToken && messages.length > 0 && (
            <Popconfirm
              title={tr('Xóa toàn bộ lịch sử trò chuyện?', 'Clear chat history?')}
              onConfirm={async () => {
                await chatbotService.clearHistory();
                setMessages([]);
                message.success(tr('Đã xóa lịch sử trò chuyện', 'Chat history cleared'));
              }}
            >
              <Button icon={<DeleteOutlined />} size="small" danger>
                {tr('Xóa lịch sử', 'Clear history')}
              </Button>
            </Popconfirm>
          )}
        </Space>
      </div>

      <Card
        style={{
          borderRadius: 16,
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        styles={{
          body: {
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          },
        }}
      >
        <div style={{ marginBottom: 14, flexShrink: 0 }}>
          <Space wrap style={{ width: '100%' }}>
            {samplePrompts.map((p) => (
              <Tag
                key={p}
                color="processing"
                style={{
                  cursor: 'pointer',
                  padding: '5px 10px',
                  whiteSpace: 'normal',
                  height: 'auto',
                  lineHeight: 1.45,
                  maxWidth: '100%',
                  marginInlineEnd: 0,
                }}
                onClick={() => sendPrompt(p)}
              >
                {p}
              </Tag>
            ))}
          </Space>
        </div>

        <div
          ref={listRef}
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            overscrollBehavior: 'contain',
            padding: 16,
            borderRadius: 12,
            background: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            marginBottom: 16,
          }}
        >
          {[greetingMessage, ...messages].map((m, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: m.role === 'assistant' && m.jobs?.length ? '100%' : 'min(76%, 680px)',
                width: m.role === 'assistant' && m.jobs?.length ? '100%' : 'fit-content',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: m.role === 'user' ? '#2563eb' : '#ffffff',
                  color: m.role === 'user' ? '#ffffff' : '#0f172a',
                  border: m.role === 'assistant' ? '1px solid #e2e8f0' : 'none',
                  whiteSpace: 'pre-line',
                  overflowWrap: 'anywhere',
                }}
              >
                <strong style={{ display: 'block', marginBottom: 4, fontSize: 12, opacity: 0.8 }}>
                  {m.role === 'user' ? (
                    <>
                      <UserOutlined /> {tr('Bạn', 'You')}
                    </>
                  ) : (
                    <>
                      <RobotOutlined /> JobNet AI
                    </>
                  )}
                </strong>
                {m.role === 'assistant' ? <ChatFormattedText content={m.content} /> : m.content}
              </div>

              {m.jobs && m.jobs.length > 0 && (
                <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
                  {m.jobs.map((job) => (
                    <JobCardItem key={job._id} job={job} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <Input
            ref={inputRef}
            size="large"
            placeholder={tr('Nhập nhu cầu tìm việc của bạn...', 'Describe the job you are looking for...')}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPressEnter={() => sendPrompt(input)}
            readOnly={loading}
          />
          <Button
            type="primary"
            size="large"
            icon={<SendOutlined />}
            loading={loading}
            onClick={() => sendPrompt(input)}
          >
            {tr('Gửi', 'Send')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
