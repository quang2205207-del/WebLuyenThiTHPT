
const { URL_RE } = require('./validators');

const QUESTION_TYPES = [
  'single_choice',
  'multiple_choice',
  'true_false',
  'short_answer',
];

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 8;

const letter = (i) => String.fromCharCode(65 + i);

function cleanUrls(list, label, errors) {
  if (list === undefined || list === null) return [];

  if (!Array.isArray(list)) {
    errors.push(`${label} phải là mảng URL`);
    return [];
  }

  if (list.length > 10) errors.push(`${label} tối đa 10 ảnh`);

  const out = [];

  list.forEach((u) => {
    if (typeof u !== 'string' || u.length > 2000 || !URL_RE.test(u.trim())) {
      errors.push(`${label} chứa URL không hợp lệ`);
    } else {
      out.push(u.trim());
    }
  });

  return out;
}

// Kiểm tra một ý đúng/sai
function validateStatement(statement, index, errors) {
  const label = String.fromCharCode(97 + index);

  if (!statement || typeof statement !== 'object' || Array.isArray(statement)) {
    errors.push(`Ý ${label} không hợp lệ`);
    return null;
  }

  const content =
    typeof statement.content === 'string'
      ? statement.content.trim()
      : '';

  if (!content) {
    errors.push(`Ý ${label} chưa có nội dung`);
  } else if (content.length > 2000) {
    errors.push(`Nội dung ý ${label} tối đa 2000 ký tự`);
  }

  if (typeof statement.answer !== 'boolean') {
    errors.push(`Ý ${label} phải có đáp án true hoặc false`);
  }

  return {
    label,
    content,
    answer: statement.answer,
  };
}

/**
 * Validate và chuẩn hóa một câu hỏi.
 *
 * Các dạng câu hỏi:
 * - single_choice: 2-8 đáp án, chỉ có 1 đáp án đúng.
 * - multiple_choice: 2-8 đáp án, có ít nhất 1 đáp án đúng.
 * - true_false: đúng 4 ý a, b, c, d; mỗi ý có đáp án true/false.
 * - short_answer: đáp án dạng số, lưu dưới dạng chuỗi.
 */
function validateQuestion(input) {
  const errors = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      value: null,
      errors: ['Câu hỏi phải là một object'],
    };
  }

  const type = input.type === undefined
    ? 'single_choice'
    : input.type;

  const typeOk = QUESTION_TYPES.includes(type);

  if (!typeOk) {
    errors.push(
      `Dạng câu hỏi không hợp lệ (chọn: ${QUESTION_TYPES.join(', ')})`,
    );
  }

  const content =
    typeof input.content === 'string'
      ? input.content.trim()
      : '';

  if (!content) {
    errors.push('Thiếu nội dung câu hỏi (content)');
  } else if (content.length > 5000) {
    errors.push('Nội dung câu hỏi tối đa 5000 ký tự');
  }

  let options = [];
  let correctAnswers = [];
  let statements = [];
  let correctAnswer = '';

  // Dạng trắc nghiệm một đáp án hoặc nhiều đáp án
  if (type === 'single_choice' || type === 'multiple_choice') {
    if (input.options !== undefined && !Array.isArray(input.options)) {
      errors.push('options phải là mảng');
    } else if (Array.isArray(input.options)) {
      input.options.forEach((o, i) => {
        const text =
          typeof o === 'string'
            ? o.trim()
            : o && typeof o.text === 'string'
              ? o.text.trim()
              : '';

        const image =
          o && typeof o === 'object' &&
          typeof o.image === 'string' && o.image.trim()
            ? o.image.trim()
            : undefined;

        if (image && !URL_RE.test(image)) {
          errors.push(`Đáp án ${letter(i)}: URL ảnh không hợp lệ`);
        }

        if (!text && !image) {
          errors.push(`Đáp án ${letter(i)} đang trống`);
        }

        if (text.length > 1000) {
          errors.push(`Đáp án ${letter(i)} tối đa 1000 ký tự`);
        }

        options.push({ text, image });
      });
    }

    if (options.length < MIN_OPTIONS || options.length > MAX_OPTIONS) {
      errors.push(
        `Câu trắc nghiệm phải có từ ${MIN_OPTIONS} đến ${MAX_OPTIONS} đáp án`,
      );
    }

    let correct = input.correctAnswers;

    if (typeof correct === 'number') {
      correct = [correct];
    }

    if (!Array.isArray(correct) || correct.length === 0) {
      errors.push('Cần chọn ít nhất một đáp án đúng (correctAnswers)');
    } else if (
      !correct.every(
        (n) => Number.isInteger(n) && n >= 0 && n < options.length,
      )
    ) {
      errors.push(
        'correctAnswers phải là chỉ số nằm trong danh sách đáp án',
      );
    } else if (new Set(correct).size !== correct.length) {
      errors.push('correctAnswers bị trùng');
    } else if (type === 'single_choice' && correct.length !== 1) {
      errors.push('Câu chọn một đáp án chỉ được có đúng 1 đáp án đúng');
    } else {
      correctAnswers = [...correct].sort((a, b) => a - b);
    }
  }

  // Dạng đúng/sai gồm bốn ý độc lập
  if (type === 'true_false') {
    if (!Array.isArray(input.statements)) {
      errors.push('Câu đúng/sai phải có mảng statements');
    } else {
      if (input.statements.length !== 4) {
        errors.push('Câu đúng/sai phải có đúng 4 ý a, b, c, d');
      }

      input.statements.forEach((statement, index) => {
        const value = validateStatement(statement, index, errors);

        if (value) {
          statements.push(value);
        }
      });
    }
  }

  // Dạng trả lời ngắn bằng số
  if (type === 'short_answer') {
    if (
      typeof input.correctAnswer !== 'string' &&
      typeof input.correctAnswer !== 'number'
    ) {
      errors.push('Đáp án đúng phải là một số');
    } else {
      correctAnswer = String(input.correctAnswer).trim();

      if (!correctAnswer) {
        errors.push('Chưa nhập đáp án đúng');
      } else if (
        !/^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(correctAnswer)
      ) {
        errors.push('Đáp án trả lời ngắn phải có định dạng số hợp lệ');
      } else if (correctAnswer.length > 100) {
        errors.push('Đáp án trả lời ngắn tối đa 100 ký tự');
      }
    }
  }

  const weight =
    input.weight === undefined ? 1 : Number(input.weight);

  if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
    errors.push('Hệ số điểm (weight) phải lớn hơn 0 và không quá 100');
  }

  let explanation = '';

  if (input.explanation !== undefined && input.explanation !== null) {
    if (typeof input.explanation !== 'string') {
      errors.push('Lời giải (explanation) phải là chuỗi');
    } else if (input.explanation.length > 5000) {
      errors.push('Lời giải tối đa 5000 ký tự');
    } else {
      explanation = input.explanation.trim();
    }
  }

  const images = cleanUrls(
    input.images,
    'Ảnh câu hỏi (images)',
    errors,
  );

  const explanationImages = cleanUrls(
    input.explanationImages,
    'Ảnh lời giải (explanationImages)',
    errors,
  );

  return {
    value: {
      type,
      content,
      images,
      options,
      correctAnswers,
      statements,
      correctAnswer,
      explanation,
      explanationImages,
      weight,
    },
    errors,
  };
}

module.exports = {
  QUESTION_TYPES,
  validateQuestion,
};
