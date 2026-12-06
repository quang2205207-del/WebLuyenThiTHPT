function question(content, options, answer, explanation) {
  return {
    type: 'single_choice',
    content,
    options: options.map((text) => ({ text })),
    correctAnswers: [answer],
    explanation,
    weight: 1,
  };
}

function createPracticeQuestions(subjectCode, variant = 0) {
  const secondSet = variant === 1;

  const banks = {
    TOAN: [
      question(
        secondSet
          ? 'Tập nghiệm của phương trình x² − 7x + 12 = 0 là:'
          : 'Tập nghiệm của phương trình x² − 5x + 6 = 0 là:',
        secondSet ? ['{2; 6}', '{3; 4}', '{−3; −4}', '{1; 12}'] : ['{1; 6}', '{2; 3}', '{−2; −3}', '{−1; −6}'],
        1,
        secondSet ? 'x² − 7x + 12 = (x − 3)(x − 4), nên nghiệm là 3 và 4.' : 'x² − 5x + 6 = (x − 2)(x − 3), nên nghiệm là 2 và 3.',
      ),
      question(
        `Giá trị của log₂(${secondSet ? '16' : '8'}) bằng:`,
        secondSet ? ['3', '4', '8', '16'] : ['2', '3', '4', '8'],
        1,
        secondSet ? 'Vì 2⁴ = 16 nên log₂(16) = 4.' : 'Vì 2³ = 8 nên log₂(8) = 3.',
      ),
      question(
        `Đạo hàm của hàm số y = x³ − ${secondSet ? '4' : '2'}x là:`,
        secondSet ? ['3x² − 4', 'x² − 4', '3x² + 4', '3x − 4'] : ['3x² − 2', 'x² − 2', '3x² + 2', '3x − 2'],
        0,
        'Dùng (x³)′ = 3x² và (ax)′ = a.',
      ),
      question(
        `Giá trị của sin(${secondSet ? 'π/3' : 'π/6'}) là:`,
        ['1/2', '√3/2', '1', '0'],
        secondSet ? 1 : 0,
        secondSet ? 'sin(π/3) = √3/2.' : 'sin(π/6) = 1/2.',
      ),
      question(
        `Tính tích phân ∫₀^${secondSet ? '4' : '2'} x dx:`,
        secondSet ? ['4', '6', '8', '16'] : ['1', '2', '3', '4'],
        secondSet ? 2 : 1,
        secondSet ? 'Nguyên hàm của x là x²/2; thay cận 0 và 4 được 8.' : 'Nguyên hàm của x là x²/2; thay cận 0 và 2 được 2.',
      ),
      question(
        `Đường thẳng y = ${secondSet ? '3x − 2' : '2x + 1'} cắt trục tung tại điểm có tung độ:`,
        secondSet ? ['3', '2', '−2', '−3'] : ['2', '1', '−1', '0'],
        secondSet ? 2 : 1,
        'Giao điểm với trục tung có hoành độ x = 0.',
      ),
      question(
        `Giới hạn limₓ→${secondSet ? '3' : '2'} (x² − ${secondSet ? '9' : '4'})/(x − ${secondSet ? '3' : '2'}) bằng:`,
        secondSet ? ['3', '5', '6', '9'] : ['2', '3', '4', '8'],
        secondSet ? 2 : 2,
        'Phân tích hiệu hai bình phương rồi rút gọn; giới hạn bằng hai lần giá trị x tiến đến.',
      ),
      question(
        `Một hộp có ${secondSet ? '4' : '3'} viên bi đỏ và 2 viên bi xanh. Lấy ngẫu nhiên một viên. Xác suất lấy được bi đỏ là:`,
        secondSet ? ['1/3', '1/2', '2/3', '4/5'] : ['1/5', '2/5', '3/5', '4/5'],
        secondSet ? 2 : 2,
        'Xác suất bằng số viên bi đỏ chia cho tổng số viên bi.',
      ),
    ],
    LY: [
      question(
        `Điện trở ${secondSet ? '6' : '4'} Ω được mắc vào hiệu điện thế ${secondSet ? '18' : '12'} V. Cường độ dòng điện là:`,
        ['2 A', '3 A', '4 A', '6 A'],
        1,
        'Theo định luật Ôm, I = U/R.',
      ),
      question(
        `Một vật chuyển động đều với tốc độ ${secondSet ? '15' : '20'} m/s trong ${secondSet ? '4' : '5'} s. Quãng đường vật đi được là:`,
        secondSet ? ['45 m', '60 m', '75 m', '90 m'] : ['20 m', '80 m', '100 m', '120 m'],
        secondSet ? 1 : 2,
        'Quãng đường chuyển động đều s = vt.',
      ),
      question(
        `Thiết bị hoạt động ở hiệu điện thế ${secondSet ? '9' : '6'} V và có dòng điện ${secondSet ? '3' : '2'} A. Công suất điện là:`,
        secondSet ? ['12 W', '18 W', '27 W', '36 W'] : ['8 W', '10 W', '12 W', '18 W'],
        secondSet ? 2 : 2,
        'Công suất điện P = UI.',
      ),
      question(
        `Vật khối lượng ${secondSet ? '4' : '2'} kg có gia tốc ${secondSet ? '2' : '3'} m/s². Hợp lực tác dụng lên vật là:`,
        secondSet ? ['2 N', '6 N', '8 N', '12 N'] : ['3 N', '5 N', '6 N', '9 N'],
        secondSet ? 2 : 2,
        'Theo định luật II Newton, F = ma.',
      ),
      question(
        `Cần nhiệt lượng bao nhiêu để đun ${secondSet ? '0,5' : '0,2'} kg nước tăng thêm ${secondSet ? '5' : '10'}°C? Biết nhiệt dung riêng của nước là 4200 J/(kg·°C).`,
        secondSet ? ['5 250 J', '10 500 J', '21 000 J', '42 000 J'] : ['4 200 J', '8 400 J', '16 800 J', '42 000 J'],
        secondSet ? 1 : 1,
        'Dùng Q = mcΔt.',
      ),
      question(
        `Một dao động có chu kỳ ${secondSet ? '0,04' : '0,02'} s. Tần số dao động là:`,
        secondSet ? ['20 Hz', '25 Hz', '40 Hz', '50 Hz'] : ['20 Hz', '25 Hz', '50 Hz', '100 Hz'],
        secondSet ? 1 : 2,
        'Tần số f = 1/T.',
      ),
      question(
        `Một lực ${secondSet ? '8' : '10'} N cùng hướng chuyển dời ${secondSet ? '3' : '2'} m. Công của lực là:`,
        secondSet ? ['11 J', '16 J', '24 J', '32 J'] : ['5 J', '10 J', '20 J', '40 J'],
        secondSet ? 2 : 2,
        'Khi lực cùng hướng chuyển dời, công A = Fs.',
      ),
      question(
        secondSet
          ? 'Trong mạch điện mắc song song, đại lượng nào có giá trị như nhau ở các nhánh?'
          : 'Trong mạch điện mắc nối tiếp, đại lượng nào có giá trị như nhau tại mọi điện trở?',
        secondSet ? ['Hiệu điện thế', 'Cường độ dòng điện', 'Điện trở', 'Công suất'] : ['Hiệu điện thế', 'Cường độ dòng điện', 'Điện tích', 'Công suất'],
        secondSet ? 0 : 1,
        secondSet ? 'Các nhánh song song có cùng hiệu điện thế giữa hai đầu.' : 'Trong mạch nối tiếp, cường độ dòng điện như nhau tại mọi phần tử.',
      ),
    ],
    HOA: [
      question(
        `Nguyên tử ${secondSet ? 'oxygen (O)' : 'natri (Na)'} có số hiệu nguyên tử ${secondSet ? '8' : '11'}. Số proton trong hạt nhân là:`,
        secondSet ? ['6', '8', '10', '16'] : ['10', '11', '12', '23'],
        1,
        'Số hiệu nguyên tử bằng số proton trong hạt nhân.',
      ),
      question(
        `Cho ${secondSet ? 'sắt (Fe)' : 'kẽm (Zn)'} tác dụng với dung dịch HCl loãng. Khí thoát ra là:`,
        ['O₂', 'Cl₂', 'H₂', 'CO₂'],
        2,
        'Kim loại đứng trước hydrogen phản ứng với HCl giải phóng khí H₂.',
      ),
      question(
        `Dung dịch có pH = ${secondSet ? '9' : '3'} có môi trường:`,
        ['Axit', 'Bazơ', 'Trung tính', 'Không thể xác định'],
        secondSet ? 1 : 0,
        secondSet ? 'Dung dịch có pH lớn hơn 7 có môi trường bazơ.' : 'Dung dịch có pH nhỏ hơn 7 có môi trường axit.',
      ),
      question(
        `Số mol chất tan trong ${secondSet ? '3' : '2'} L dung dịch ${secondSet ? '0,2' : '0,5'} M là:`,
        secondSet ? ['0,2 mol', '0,4 mol', '0,6 mol', '1,5 mol'] : ['0,5 mol', '1 mol', '1,5 mol', '2 mol'],
        secondSet ? 2 : 1,
        'Số mol n = CM × V.',
      ),
      question(
        'Phản ứng giữa axit và bazơ tạo thành sản phẩm chính nào?',
        ['Muối và nước', 'Kim loại và oxygen', 'Muối và hydrogen', 'Axit mới'],
        0,
        'Phản ứng trung hòa axit–bazơ tạo muối và nước.',
      ),
      question(
        secondSet
          ? 'Đưa que đóm đang cháy đến gần khí hydrogen, hiện tượng đặc trưng là:'
          : 'Dẫn khí carbon dioxide vào nước vôi trong, hiện tượng thường thấy là:',
        secondSet ? ['Que đóm tắt ngay, không tiếng động', 'Khí cháy với tiếng nổ nhỏ', 'Xuất hiện kết tủa xanh', 'Dung dịch chuyển màu tím'] : ['Dung dịch hóa xanh', 'Xuất hiện kết tủa trắng làm đục dung dịch', 'Có kết tủa đỏ', 'Không có hiện tượng'],
        secondSet ? 1 : 1,
        secondSet ? 'Hydrogen cháy tạo tiếng nổ nhỏ khi thử với lượng khí thích hợp.' : 'CO₂ phản ứng với Ca(OH)₂ tạo kết tủa CaCO₃ màu trắng.',
      ),
      question(
        secondSet
          ? 'Trong phân tử oxygen O₂, hai nguyên tử oxygen liên kết với nhau chủ yếu bằng loại liên kết nào?'
          : 'Liên kết hóa học chủ yếu trong tinh thể sodium chloride (NaCl) là:',
        secondSet ? ['Liên kết ion', 'Liên kết cộng hóa trị', 'Liên kết kim loại', 'Liên kết hydrogen'] : ['Liên kết cộng hóa trị', 'Liên kết ion', 'Liên kết kim loại', 'Liên kết hydrogen'],
        secondSet ? 1 : 1,
        secondSet ? 'Hai nguyên tử phi kim oxygen dùng chung cặp electron, tạo liên kết cộng hóa trị.' : 'Na nhường electron cho Cl, tạo các ion trái dấu hút nhau.',
      ),
      question(
        `Khối lượng mol của ${secondSet ? 'carbon dioxide (CO₂)' : 'nước (H₂O)'} xấp xỉ bằng:`,
        secondSet ? ['18 g/mol', '28 g/mol', '40 g/mol', '44 g/mol'] : ['16 g/mol', '18 g/mol', '20 g/mol', '32 g/mol'],
        secondSet ? 3 : 1,
        secondSet ? 'M(CO₂) = 12 + 2×16 = 44 g/mol.' : 'M(H₂O) = 2×1 + 16 = 18 g/mol.',
      ),
    ],
    SINH: [
      question(
        `Bào quan nào là nơi diễn ra phần lớn quá trình ${secondSet ? 'tạo ATP trong hô hấp tế bào' : 'hô hấp tế bào hiếu khí'}?`,
        ['Ribosome', 'Ti thể', 'Bộ máy Golgi', 'Không bào'],
        1,
        'Ti thể là nơi diễn ra phần lớn quá trình hô hấp hiếu khí và tạo ATP.',
      ),
      question(
        `Trong DNA, base ${secondSet ? 'guanine (G)' : 'adenine (A)'} bắt cặp bổ sung với:`,
        secondSet ? ['Adenine (A)', 'Cytosine (C)', 'Thymine (T)', 'Uracil (U)'] : ['Cytosine (C)', 'Guanine (G)', 'Thymine (T)', 'Uracil (U)'],
        secondSet ? 1 : 2,
        secondSet ? 'Trong DNA, G bắt cặp với C.' : 'Trong DNA, A bắt cặp với T.',
      ),
      question(
        `Ở tế bào thực vật, bào quan chứa diệp lục và thực hiện ${secondSet ? 'quang hợp' : 'quá trình chuyển năng lượng ánh sáng thành hóa năng'} là:`,
        ['Ti thể', 'Lục lạp', 'Lysosome', 'Trung thể'],
        1,
        'Lục lạp chứa diệp lục và là nơi diễn ra quang hợp.',
      ),
      question(
        secondSet
          ? 'Đơn vị cơ bản mang thông tin quy định một sản phẩm chức năng của gene là:'
          : 'Đơn vị cấu trúc và chức năng cơ bản của cơ thể sống là:',
        secondSet ? ['Gene', 'Màng sinh chất', 'Ribosome', 'Nhiễm sắc thể'] : ['Mô', 'Cơ quan', 'Tế bào', 'Hệ cơ quan'],
        secondSet ? 0 : 2,
        secondSet ? 'Gene là một đoạn DNA mang thông tin tạo sản phẩm chức năng.' : 'Tế bào là đơn vị cấu trúc và chức năng cơ bản của cơ thể sống.',
      ),
      question(
        `Ở tế bào nhân thực, quá trình ${secondSet ? 'dịch mã' : 'phiên mã'} chủ yếu diễn ra tại:`,
        secondSet ? ['Nhân tế bào', 'Ribosome', 'Bộ máy Golgi', 'Màng sinh chất'] : ['Nhân tế bào', 'Ti thể', 'Không bào', 'Thành tế bào'],
        secondSet ? 1 : 0,
        secondSet ? 'Dịch mã diễn ra trên ribosome.' : 'Ở tế bào nhân thực, phiên mã chủ yếu diễn ra trong nhân.',
      ),
      question(
        `Ở phép lai Aa × Aa, xác suất đời con có kiểu gene ${secondSet ? 'aa' : 'Aa'} là:`,
        ['1/4', '1/2', '3/4', '1'],
        secondSet ? 0 : 1,
        secondSet ? 'Tỉ lệ kiểu gene đời con là 1 AA : 2 Aa : 1 aa.' : 'Hai trong bốn tổ hợp giao tử tạo kiểu gene Aa.',
      ),
      question(
        secondSet
          ? 'Vận chuyển chủ động qua màng tế bào thường cần yếu tố nào?'
          : 'Trong thẩm thấu, nước thường di chuyển qua màng bán thấm theo hướng nào?',
        secondSet ? ['Năng lượng ATP', 'Không cần protein màng', 'Chỉ theo chiều khuếch tán', 'Ánh sáng trực tiếp'] : ['Từ nơi có nồng độ chất tan cao đến thấp', 'Từ nơi có nồng độ chất tan thấp đến cao', 'Không phụ thuộc nồng độ', 'Chỉ đi ra khỏi tế bào'],
        secondSet ? 0 : 1,
        secondSet ? 'Vận chuyển chủ động đi ngược gradient nồng độ nên thường cần năng lượng ATP.' : 'Nước đi từ môi trường loãng hơn về phía môi trường có nồng độ chất tan cao hơn.',
      ),
      question(
        secondSet
          ? 'Trong một hệ sinh thái, nhóm sinh vật nào chuyển năng lượng ánh sáng thành năng lượng hóa học?'
          : 'Theo chọn lọc tự nhiên, cá thể có biến dị thích nghi hơn thường có xu hướng:',
        secondSet ? ['Sinh vật sản xuất', 'Sinh vật tiêu thụ bậc cao', 'Chỉ sinh vật phân giải', 'Chỉ động vật ăn thịt'] : ['Có cơ hội sống sót và sinh sản cao hơn', 'Luôn ngừng sinh sản', 'Không truyền đặc điểm cho đời sau', 'Biến đổi theo nhu cầu trong một đời'],
        0,
        secondSet ? 'Sinh vật sản xuất như thực vật hấp thụ năng lượng ánh sáng để tổng hợp chất hữu cơ.' : 'Chọn lọc tự nhiên làm tăng khả năng sống sót và sinh sản của biến dị thích nghi.',
      ),
    ],
    ANH: [
      question(
        'She _____ to school by bus every day.',
        ['go', 'goes', 'is go', 'going'],
        1,
        'Chủ ngữ ngôi thứ ba số ít ở thì hiện tại đơn dùng động từ thêm -s/-es.',
      ),
      question(
        'They _____ dinner when I called last night.',
        ['have', 'had', 'were having', 'are having'],
        2,
        'Hành động đang diễn ra tại thời điểm một hành động khác xen vào dùng quá khứ tiếp diễn.',
      ),
      question(
        `The ${secondSet ? 'letters' : 'book'} _____ by millions of people worldwide.`,
        ['read', 'is read', 'are read', 'has reading'],
        secondSet ? 2 : 1,
        'Câu bị động hiện tại đơn dùng am/is/are + past participle.',
      ),
      question(
        `Choose the word closest in meaning to “${secondSet ? 'essential' : 'rapid'}”.`,
        secondSet ? ['Optional', 'Necessary', 'Ordinary', 'Distant'] : ['Slow', 'Fast', 'Quiet', 'Careful'],
        1,
        secondSet ? 'Essential means necessary or very important.' : 'Rapid means fast or quick.',
      ),
      question(
        `We have lived in this town _____ ${secondSet ? '2020' : 'five years'}.`,
        secondSet ? ['for', 'since', 'during', 'by'] : ['since', 'for', 'from', 'at'],
        secondSet ? 1 : 1,
        secondSet ? 'Since đi với mốc thời gian bắt đầu.' : 'For đi với một khoảng thời gian.',
      ),
      question(
        `If it ${secondSet ? 'rains' : 'is sunny'} tomorrow, we _____ at home.`,
        ['stay', 'stayed', 'will stay', 'would stayed'],
        2,
        'Câu điều kiện loại 1 có mệnh đề if ở hiện tại đơn và mệnh đề chính dùng will + động từ.',
      ),
      question(
        `This is the student _____ won the science competition.`,
        ['which', 'whose', 'who', 'where'],
        2,
        'Who thay cho danh từ chỉ người và làm chủ ngữ trong mệnh đề quan hệ.',
      ),
      question(
        `Mount Everest is _____ mountain in the world.`,
        ['high', 'higher', 'highest', 'the highest'],
        3,
        'So sánh nhất với tính từ ngắn dùng the + tính từ-est.',
      ),
    ],
  };

  const questions = banks[subjectCode];
  if (!questions) throw new Error(`Unsupported subject code: ${subjectCode}`);
  return questions;
}

module.exports = { createPracticeQuestions };
