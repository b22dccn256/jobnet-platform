'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Button,
  Card,
  Divider,
  Form,
  Input,
  Radio,
  Select,
  Space,
  Tag,
  message,
} from 'antd';
import {
  BankOutlined,
  CreditCardOutlined,
  LockOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useLanguage } from '@/providers/LanguageProvider';

type PaymentMethod = 'VNBANK' | 'INTCARD' | 'VNPAYQR';

interface TestCardPreset {
  id: string;
  method: PaymentMethod;
  bankCode: string;
  labelVi: string;
  labelEn: string;
  badgeVi: string;
  badgeEn: string;
  color: string;
  cardNumber: string;
  cardHolder: string;
  expiryOrIssue: string;
  cvv?: string;
  otp?: string;
  responseCode: '00' | '51';
}

const TEST_CARDS: TestCardPreset[] = [
  {
    id: 'ncb-success',
    method: 'VNBANK',
    bankCode: 'NCB',
    labelVi: 'Thẻ ATM NCB (Thành công)',
    labelEn: 'NCB ATM Card (Success)',
    badgeVi: 'Mã 00 · Thành công',
    badgeEn: 'Code 00 · Success',
    color: 'green',
    cardNumber: '9704198526191432198',
    cardHolder: 'NGUYEN VAN A',
    expiryOrIssue: '07/15',
    otp: '123456',
    responseCode: '00',
  },
  {
    id: 'ncb-insufficient',
    method: 'VNBANK',
    bankCode: 'NCB',
    labelVi: 'Thẻ ATM Test (Không đủ số dư)',
    labelEn: 'ATM Test Card (Insufficient funds)',
    badgeVi: 'Mã 51 · Thất bại',
    badgeEn: 'Code 51 · Failed',
    color: 'red',
    cardNumber: '9704198526191432199',
    cardHolder: 'NGUYEN VAN B',
    expiryOrIssue: '07/15',
    otp: '123456',
    responseCode: '51',
  },
  {
    id: 'visa-success',
    method: 'INTCARD',
    bankCode: 'VISA',
    labelVi: 'Thẻ Quốc tế Visa Test (Thành công)',
    labelEn: 'Visa International Test (Success)',
    badgeVi: 'Mã 00 · Thành công',
    badgeEn: 'Code 00 · Success',
    color: 'blue',
    cardNumber: '4000001234567890',
    cardHolder: 'TRAN THI B',
    expiryOrIssue: '12/28',
    cvv: '123',
    responseCode: '00',
  },
];

function CheckoutContent() {
  const { tr } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form] = Form.useForm();

  const paymentRef = searchParams.get('ref') || '';
  const amount = Number(searchParams.get('amount') || 0);
  const packageName = searchParams.get('pkg') || 'Premium';

  const [method, setMethod] = useState<PaymentMethod>('VNBANK');
  const [bankCode, setBankCode] = useState('NCB');
  const [step, setStep] = useState<'input' | 'otp'>('input');
  const [otpInput, setOtpInput] = useState('123456');
  const [pendingCardNumber, setPendingCardNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!paymentRef) {
    return (
      <Card style={{ borderRadius: 16, maxWidth: 640, margin: '0 auto' }}>
        <Alert
          type="warning"
          showIcon
          message={tr('Không tìm thấy thông tin giao dịch', 'Missing transaction reference')}
          description={tr(
            'Vui lòng chọn gói dịch vụ từ trang Nâng cấp để tạo giao dịch thanh toán mới.',
            'Please select a subscription package from the Upgrade page to start a payment.',
          )}
          action={
            <Button type="primary" onClick={() => router.push('/employer/upgrade')}>
              {tr('Quay lại trang nâng cấp', 'Back to Upgrade')}
            </Button>
          }
        />
      </Card>
    );
  }

  const redirectToReturn = (responseCode: string, usedBankCode: string) => {
    setSubmitting(true);
    const qs = new URLSearchParams({
      vnp_TxnRef: paymentRef,
      vnp_Amount: String(Math.round(amount * 100)),
      vnp_ResponseCode: responseCode,
      vnp_TransactionStatus: responseCode === '00' ? '00' : '02',
      vnp_BankCode: usedBankCode,
      vnp_OrderInfo: `Thanh toan goi ${packageName}`,
      vnp_SecureHash: 'MOCK_VALID',
    }).toString();
    router.push(`/employer/payment/vnpay-return?${qs}`);
  };

  const applyTestCard = (preset: TestCardPreset) => {
    setMethod(preset.method);
    setBankCode(preset.bankCode);
    setStep('input');
    form.setFieldsValue({
      bankCode: preset.bankCode,
      cardNumber: preset.cardNumber,
      cardHolder: preset.cardHolder,
      expiryOrIssue: preset.expiryOrIssue,
      cvv: preset.cvv || '',
    });
    if (preset.otp) {
      setOtpInput(preset.otp);
    }
    message.info(
      tr(
        `Đã điền thẻ mẫu: ${preset.labelVi}`,
        `Test card applied: ${preset.labelEn}`,
      ),
    );
  };

  const handleCardSubmit = (values: { cardNumber: string }) => {
    const cleanNum = String(values.cardNumber || '').replace(/\s+/g, '');
    if (method === 'VNBANK') {
      setPendingCardNumber(cleanNum);
      setStep('otp');
      return;
    }
    const responseCode = cleanNum.endsWith('199') ? '51' : '00';
    redirectToReturn(responseCode, bankCode || 'VISA');
  };

  const handleOtpConfirm = () => {
    if (otpInput.trim() !== '123456') {
      message.error(tr('Mã OTP test hợp lệ là 123456', 'Valid sandbox OTP is 123456'));
      return;
    }
    const responseCode = pendingCardNumber.endsWith('199') ? '51' : '00';
    redirectToReturn(responseCode, bankCode || 'NCB');
  };

  return (
    <div style={{ maxWidth: 920, margin: '0 auto' }}>
      <div className="section__head" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section__title">{tr('Cổng thanh toán VNPay Sandbox', 'VNPay Sandbox Payment Gateway')}</h1>
          <p className="section__subtitle">
            {tr(
              'Chọn phương thức thanh toán hoặc dùng thẻ mẫu bên dưới để kiểm thử giao dịch',
              'Choose a payment method or apply a test card below to simulate checkout',
            )}
          </p>
        </div>
        <Tag color="blue" icon={<SafetyCertificateOutlined />} style={{ padding: '6px 12px' }}>
          Sandbox Demo Mode
        </Tag>
      </div>

      {/* Test Cards Quick-Fill Strip */}
      <Card
        size="small"
        style={{ borderRadius: 14, marginBottom: 18, background: '#f8fafc', borderColor: '#cbd5e1' }}
        title={
          <Space>
            <ThunderboltOutlined style={{ color: '#2563eb' }} />
            <span>{tr('Thẻ mẫu để test nhanh (bấm để tự điền)', 'Test cards for quick testing (click to autofill)')}</span>
          </Space>
        }
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: 10,
          }}
        >
          {TEST_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => applyTestCard(card)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                cursor: 'pointer',
                display: 'grid',
                gap: 4,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                <strong style={{ fontSize: 13, color: '#0f172a' }}>
                  {tr(card.labelVi, card.labelEn)}
                </strong>
                <Tag color={card.color} style={{ margin: 0, fontSize: 11 }}>
                  {tr(card.badgeVi, card.badgeEn)}
                </Tag>
              </div>
              <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#334155' }}>
                {card.cardNumber}
              </span>
              <span style={{ fontSize: 11.5, color: '#64748b' }}>
                {card.cardHolder} · {card.expiryOrIssue}
                {card.otp ? ` · OTP: ${card.otp}` : ` · CVV: ${card.cvv}`}
              </span>
            </button>
          ))}
        </div>
      </Card>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.5fr) minmax(260px, 1fr)',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Left: Payment Methods & Form */}
        <Card style={{ borderRadius: 16 }}>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 10 }}>
              {tr('1. Chọn hình thức thanh toán', '1. Select payment method')}
            </div>
            <Radio.Group
              value={method}
              onChange={(e) => {
                const next = e.target.value as PaymentMethod;
                setMethod(next);
                setStep('input');
                if (next === 'INTCARD') setBankCode('VISA');
                else if (next === 'VNBANK') setBankCode('NCB');
                else setBankCode('VNPAYQR');
              }}
              style={{ display: 'grid', gap: 10, width: '100%' }}
            >
              <Radio value="VNBANK" style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 10, margin: 0 }}>
                <Space>
                  <BankOutlined style={{ color: '#2563eb' }} />
                  <span>{tr('Thẻ ATM / Tài khoản ngân hàng nội địa (VNBANK)', 'Domestic ATM Card / Bank Account (VNBANK)')}</span>
                </Space>
              </Radio>
              <Radio value="INTCARD" style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 10, margin: 0 }}>
                <Space>
                  <CreditCardOutlined style={{ color: '#7c3aed' }} />
                  <span>{tr('Thẻ thanh toán quốc tế Visa / Mastercard / JCB (INTCARD)', 'International Card Visa / Mastercard / JCB (INTCARD)')}</span>
                </Space>
              </Radio>
              <Radio value="VNPAYQR" style={{ padding: '10px 12px', border: '1px solid #e2e8f0', borderRadius: 10, margin: 0 }}>
                <Space>
                  <QrcodeOutlined style={{ color: '#059669' }} />
                  <span>{tr('Ứng dụng Mobile Banking / Ví VNPay-QR (VNPAYQR)', 'Mobile Banking / VNPay-QR App (VNPAYQR)')}</span>
                </Space>
              </Radio>
            </Radio.Group>
          </div>

          <Divider style={{ margin: '16px 0' }} />

          {method === 'VNPAYQR' ? (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div
                style={{
                  width: 170,
                  height: 170,
                  margin: '0 auto 12px',
                  borderRadius: 14,
                  border: '2px dashed #94a3b8',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: '#f8fafc',
                  gap: 8,
                }}
              >
                <QrcodeOutlined style={{ fontSize: 78, color: '#0f172a' }} />
                <span style={{ fontSize: 11.5, color: '#64748b', fontFamily: 'monospace' }}>
                  {paymentRef}
                </span>
              </div>
              <p style={{ fontSize: 13.5, color: '#475569', marginBottom: 16 }}>
                {tr(
                  'Quét mã QR bằng ứng dụng ngân hàng hoặc bấm xác nhận bên dưới để mô phỏng quét thành công.',
                  'Scan QR with your banking app or click confirm below to simulate a successful scan.',
                )}
              </p>
              <Space>
                <Button onClick={() => redirectToReturn('24', 'VNPAYQR')} disabled={submitting}>
                  {tr('Hủy giao dịch', 'Cancel payment')}
                </Button>
                <Button
                  type="primary"
                  loading={submitting}
                  onClick={() => redirectToReturn('00', 'VNPAYQR')}
                >
                  {tr('Xác nhận đã thanh toán QR', 'Confirm QR payment')}
                </Button>
              </Space>
            </div>
          ) : step === 'otp' ? (
            <div>
              <Alert
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
                message={tr('Xác thực OTP ngân hàng', 'Bank OTP verification')}
                description={tr(
                  'Nhập mã OTP test "123456" để hoàn tất giao dịch.',
                  'Enter sandbox OTP "123456" to complete the transaction.',
                )}
              />
              <Form layout="vertical" onFinish={handleOtpConfirm}>
                <Form.Item label={tr('Mã xác thực OTP', 'OTP Code')} required>
                  <Input
                    size="large"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="123456"
                    maxLength={6}
                  />
                </Form.Item>
                <Space>
                  <Button onClick={() => setStep('input')} disabled={submitting}>
                    {tr('Quay lại', 'Back')}
                  </Button>
                  <Button onClick={() => redirectToReturn('24', bankCode)} disabled={submitting}>
                    {tr('Hủy giao dịch', 'Cancel')}
                  </Button>
                  <Button type="primary" htmlType="submit" loading={submitting} icon={<LockOutlined />}>
                    {tr('Xác nhận thanh toán', 'Confirm payment')}
                  </Button>
                </Space>
              </Form>
            </div>
          ) : (
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                bankCode: 'NCB',
                cardNumber: '9704198526191432198',
                cardHolder: 'NGUYEN VAN A',
                expiryOrIssue: '07/15',
              }}
              onFinish={handleCardSubmit}
            >
              <div style={{ fontWeight: 600, marginBottom: 12 }}>
                {tr('2. Nhập thông tin thẻ thanh toán', '2. Enter card details')}
              </div>

              {method === 'VNBANK' && (
                <Form.Item label={tr('Ngân hàng nội địa', 'Domestic bank')} name="bankCode">
                  <Select
                    value={bankCode}
                    onChange={(v) => setBankCode(v)}
                    options={[
                      { value: 'NCB', label: 'NCB – Ngân hàng Quốc Dân (Test chuẩn)' },
                      { value: 'VCB', label: 'Vietcombank' },
                      { value: 'TCB', label: 'Techcombank' },
                      { value: 'MB', label: 'MBBank' },
                      { value: 'BIDV', label: 'BIDV' },
                    ]}
                  />
                </Form.Item>
              )}

              <Form.Item
                name="cardNumber"
                label={tr('Số thẻ', 'Card number')}
                rules={[
                  { required: true, message: tr('Nhập số thẻ', 'Enter card number') },
                  { min: 12, message: tr('Số thẻ không hợp lệ', 'Invalid card number') },
                ]}
              >
                <Input
                  size="large"
                  placeholder={method === 'VNBANK' ? '9704198526191432198' : '4000001234567890'}
                />
              </Form.Item>

              <Form.Item
                name="cardHolder"
                label={tr('Tên chủ thẻ (không dấu)', 'Cardholder name')}
                rules={[{ required: true, message: tr('Nhập tên chủ thẻ', 'Enter cardholder name') }]}
              >
                <Input size="large" placeholder="NGUYEN VAN A" />
              </Form.Item>

              <div className="form-grid-2">
                <Form.Item
                  name="expiryOrIssue"
                  label={method === 'VNBANK' ? tr('Ngày phát hành (MM/YY)', 'Issue date (MM/YY)') : tr('Ngày hết hạn (MM/YY)', 'Expiry date (MM/YY)')}
                  rules={[{ required: true, message: tr('Nhập MM/YY', 'Enter MM/YY') }]}
                >
                  <Input size="large" placeholder={method === 'VNBANK' ? '07/15' : '12/28'} />
                </Form.Item>

                {method === 'INTCARD' && (
                  <Form.Item
                    name="cvv"
                    label="CVV / CVC"
                    rules={[{ required: true, message: tr('Nhập mã CVV', 'Enter CVV') }]}
                  >
                    <Input size="large" placeholder="123" maxLength={4} />
                  </Form.Item>
                )}
              </div>

              <Space wrap>
                <Button onClick={() => redirectToReturn('24', bankCode)} disabled={submitting}>
                  {tr('Hủy giao dịch', 'Cancel payment')}
                </Button>
                <Button type="primary" size="large" htmlType="submit" loading={submitting} icon={<LockOutlined />}>
                  {method === 'VNBANK'
                    ? tr('Tiếp tục xác thực OTP', 'Continue to OTP')
                    : tr('Thanh toán ngay', 'Pay now')}
                </Button>
              </Space>
            </Form>
          )}
        </Card>

        {/* Right: Order Summary */}
        <Card title={tr('Thông tin đơn hàng', 'Order Summary')} style={{ borderRadius: 16 }}>
          <div style={{ display: 'grid', gap: 12, fontSize: 13.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: '#64748b' }}>{tr('Đơn vị cung cấp:', 'Merchant:')}</span>
              <strong>JobNet Platform</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: '#64748b' }}>{tr('Gói dịch vụ:', 'Package:')}</span>
              <strong style={{ textAlign: 'right' }}>{packageName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ color: '#64748b' }}>{tr('Mã giao dịch:', 'Transaction ref:')}</span>
              <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{paymentRef}</span>
            </div>
            <Divider style={{ margin: '4px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ color: '#64748b' }}>{tr('Số tiền thanh toán:', 'Total amount:')}</span>
              <strong style={{ fontSize: 20, color: '#2563eb' }}>
                {amount.toLocaleString('vi-VN')} VND
              </strong>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function VnpaySandboxCheckoutPage() {
  const { tr } = useLanguage();
  return (
    <Suspense fallback={<div>{tr('Đang tải cổng thanh toán...', 'Loading payment gateway...')}</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
