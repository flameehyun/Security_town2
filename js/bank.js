/* 기본 문제 은행: 노트를 쓰지 않아도 바로, 몇 번이든 플레이할 수 있게 하는 보안·IT 기본 개념.
 * alias = 직접 입력 문제에서 함께 정답으로 인정하는 표기 */
(function () {
  'use strict';

  var RAW = {
    '네트워크': [
      ['방화벽', '정해진 규칙에 따라 네트워크 트래픽을 허용하거나 차단하는 보안 장치'],
      ['DMZ', '외부에 공개할 서버를 내부망과 분리해 두는 완충 구역'],
      ['NAT', '사설 IP 주소를 공인 IP 주소로 바꿔 주는 주소 변환 기술'],
      ['VPN', '공용망 위에 암호화된 터널을 만들어 사설망처럼 통신하는 기술'],
      ['DNS', '도메인 이름을 IP 주소로 바꿔 주는 시스템'],
      ['DHCP', '네트워크에 접속한 장치에 IP 주소를 자동으로 나눠 주는 프로토콜'],
      ['TCP', '연결을 맺고 데이터의 순서와 도착을 보장하는 전송 프로토콜'],
      ['UDP', '연결 없이 빠르게 보내지만 도착을 보장하지 않는 전송 프로토콜'],
      ['3-way handshake', 'SYN, SYN-ACK, ACK 세 번의 신호로 TCP 연결을 맺는 과정', ['3웨이핸드셰이크', '쓰리웨이핸드셰이크']],
      ['ARP', 'IP 주소로 같은 네트워크 장치의 MAC 주소를 알아내는 프로토콜'],
      ['서브넷 마스크', 'IP 주소에서 네트워크 부분과 호스트 부분을 나누는 값'],
      ['라우터', '서로 다른 네트워크 사이에서 패킷의 경로를 정해 전달하는 장비'],
      ['스위치', '같은 네트워크 안에서 MAC 주소를 보고 프레임을 전달하는 장비'],
      ['VLAN', '물리적으로 하나인 스위치를 논리적으로 여러 네트워크로 나누는 기술'],
      ['IDS', '네트워크나 시스템의 침입 흔적을 탐지해 알리는 시스템', ['침입탐지시스템']],
      ['IPS', '침입을 탐지하면 해당 트래픽을 바로 차단하는 시스템', ['침입방지시스템']],
      ['포트 스캔', '대상 시스템에서 열려 있는 포트와 서비스를 찾아내는 행위'],
      ['OSI 7계층', '네트워크 통신을 물리 계층부터 응용 계층까지 일곱 단계로 나눈 표준 모델', ['OSI']]
    ],
    '클라우드': [
      ['IaaS', '서버·스토리지·네트워크 같은 인프라를 빌려 쓰는 클라우드 서비스 모델'],
      ['PaaS', '개발과 실행에 필요한 플랫폼까지 제공하는 클라우드 서비스 모델'],
      ['SaaS', '완성된 소프트웨어를 인터넷으로 바로 쓰는 클라우드 서비스 모델'],
      ['퍼블릭 클라우드', '여러 고객이 클라우드 사업자의 자원을 함께 나눠 쓰는 형태'],
      ['프라이빗 클라우드', '한 조직만 전용으로 쓰는 클라우드 환경'],
      ['하이브리드 클라우드', '자체 서버나 프라이빗 클라우드와 퍼블릭 클라우드를 함께 쓰는 형태'],
      ['가상 머신', '하이퍼바이저 위에서 독립된 운영체제를 실행하는 가상의 컴퓨터', ['VM']],
      ['하이퍼바이저', '하나의 물리 서버에서 여러 가상 머신을 만들고 관리하는 소프트웨어'],
      ['컨테이너', '애플리케이션과 실행 환경을 묶어 운영체제 커널을 공유하며 실행하는 단위'],
      ['도커 이미지', '컨테이너를 만들기 위한 읽기 전용 템플릿'],
      ['쿠버네티스', '여러 컨테이너의 배포·확장·관리를 자동화하는 오케스트레이션 도구', ['k8s', 'Kubernetes']],
      ['오토 스케일링', '사용량에 따라 서버 수를 자동으로 늘리거나 줄이는 기능'],
      ['로드 밸런서', '들어오는 요청을 여러 서버에 나눠 보내는 장치나 서비스'],
      ['객체 스토리지', '파일을 고유 키와 메타데이터를 가진 객체로 저장하는 저장소', ['S3']],
      ['IAM', '클라우드에서 사용자와 역할별로 접근 권한을 관리하는 서비스'],
      ['공동 책임 모델', '클라우드 보안을 사업자와 고객이 영역을 나눠 책임지는 원칙'],
      ['서버리스', '서버 관리 없이 이벤트가 발생할 때만 코드를 실행하는 방식'],
      ['CDN', '콘텐츠를 사용자와 가까운 서버에 캐시해 빠르게 전달하는 네트워크']
    ],
    '데이터베이스': [
      ['기본키', '테이블에서 각 행을 유일하게 구분하는 키', ['PK', 'Primary Key']],
      ['외래키', '다른 테이블의 기본키를 참조해 테이블 사이 관계를 만드는 키', ['FK', 'Foreign Key']],
      ['정규화', '데이터 중복을 줄이기 위해 테이블을 나누는 설계 과정'],
      ['트랜잭션', '한 번에 모두 성공하거나 모두 취소되어야 하는 작업 단위'],
      ['ACID', '트랜잭션이 지켜야 할 원자성·일관성·고립성·지속성'],
      ['인덱스', '검색 속도를 높이기 위해 컬럼 값을 따로 정렬해 둔 자료 구조'],
      ['SQL', '관계형 데이터베이스를 정의하고 조회·조작하는 표준 언어'],
      ['DDL', 'CREATE, ALTER, DROP처럼 데이터 구조를 정의하는 명령'],
      ['DML', 'SELECT, INSERT, UPDATE, DELETE처럼 데이터를 다루는 명령'],
      ['DCL', 'GRANT, REVOKE처럼 권한을 주고 회수하는 명령'],
      ['조인', '두 개 이상의 테이블을 공통 컬럼으로 연결해 조회하는 것', ['JOIN']],
      ['뷰', '하나 이상의 테이블로 만든 가상의 테이블', ['VIEW']],
      ['커밋', '트랜잭션의 변경 내용을 데이터베이스에 확정하는 명령', ['COMMIT']],
      ['롤백', '트랜잭션의 변경 내용을 취소하고 이전 상태로 되돌리는 명령', ['ROLLBACK']],
      ['NoSQL', '고정된 테이블 구조 없이 문서·키값 등으로 데이터를 저장하는 데이터베이스'],
      ['SQL 인젝션', '입력값에 SQL 구문을 넣어 데이터베이스를 조작하는 공격', ['SQLi', 'SQL Injection']],
      ['Prepared Statement', 'SQL 구조와 입력값을 분리해 실행해서 입력값 조작 공격을 막는 방법', ['프리페어드스테이트먼트']],
      ['백업', '장애나 사고에 대비해 데이터를 다른 곳에 복사해 두는 것']
    ],
    '정보보안': [
      ['기밀성', '인가된 사람만 정보를 볼 수 있게 하는 보안 요소'],
      ['무결성', '정보가 허가 없이 바뀌지 않도록 보장하는 보안 요소'],
      ['가용성', '필요할 때 언제든 정보와 서비스를 쓸 수 있게 하는 보안 요소'],
      ['인증', '사용자가 주장하는 신원이 맞는지 확인하는 과정'],
      ['인가', '인증된 사용자에게 어떤 자원에 접근할 권한이 있는지 정하는 과정'],
      ['다중 인증', '비밀번호 외에 OTP·생체 정보 등 두 가지 이상 요소로 신원을 확인하는 방식', ['MFA', '2단계인증']],
      ['대칭키 암호', '암호화와 복호화에 같은 키를 쓰는 방식 (예: AES)'],
      ['공개키 암호', '공개키로 암호화하고 개인키로 복호화하는 방식 (예: RSA)', ['비대칭키암호']],
      ['해시 함수', '임의 길이 입력을 고정 길이 값으로 바꾸며 원래 값으로 되돌릴 수 없는 함수'],
      ['전자서명', '개인키로 서명해 작성자를 확인하고 위변조를 막는 기술'],
      ['피싱', '믿을 만한 기관을 사칭해 계정 정보나 개인정보를 빼내는 공격'],
      ['랜섬웨어', '파일을 암호화한 뒤 풀어 주는 대가로 돈을 요구하는 악성코드'],
      ['DDoS', '여러 장치에서 한꺼번에 트래픽을 보내 서비스를 마비시키는 공격', ['디도스']],
      ['XSS', '웹 페이지에 악성 스크립트를 심어 다른 사용자 브라우저에서 실행시키는 공격', ['크로스사이트스크립팅']],
      ['최소 권한 원칙', '사용자와 프로그램에 꼭 필요한 권한만 주는 원칙'],
      ['제로 트러스트', '내부와 외부를 구분하지 않고 모든 접근을 매번 검증하는 보안 모델'],
      ['취약점', '공격자가 악용할 수 있는 시스템의 약점'],
      ['사회공학', '기술보다 사람의 심리와 실수를 이용해 정보를 얻어 내는 공격 기법']
    ]
  };

  // 영어 출제용: 위 RAW와 같은 순서로 [영어 용어, 영어 설명, 영어 별칭]
  var EN = {
    '네트워크': [
      ['Firewall', 'A security device that allows or blocks network traffic based on defined rules'],
      ['DMZ', 'A buffer zone that separates public-facing servers from the internal network'],
      ['NAT', 'Address translation that converts private IP addresses into a public IP address'],
      ['VPN', 'Creates an encrypted tunnel over a public network to communicate like a private network'],
      ['DNS', 'The system that translates domain names into IP addresses'],
      ['DHCP', 'A protocol that automatically assigns IP addresses to devices joining a network'],
      ['TCP', 'A connection-oriented transport protocol that guarantees the order and delivery of data'],
      ['UDP', 'A connectionless transport protocol that is fast but does not guarantee delivery'],
      ['3-way handshake', 'The process of opening a TCP connection with SYN, SYN-ACK and ACK', ['three way handshake']],
      ['ARP', 'A protocol that finds the MAC address of a device on the same network from its IP address'],
      ['Subnet mask', 'A value that splits an IP address into its network part and host part'],
      ['Router', 'A device that chooses paths and forwards packets between different networks'],
      ['Switch', 'A device that forwards frames inside the same network based on MAC addresses'],
      ['VLAN', 'A technology that logically divides one physical switch into several networks'],
      ['IDS', 'A system that detects signs of intrusion on a network or host and raises alerts', ['Intrusion Detection System']],
      ['IPS', 'A system that immediately blocks the traffic when it detects an intrusion', ['Intrusion Prevention System']],
      ['Port scan', 'Probing a target system to find its open ports and running services', ['Port scanning']],
      ['OSI 7 layers', 'A reference model that divides network communication into seven layers, from physical to application', ['OSI', 'OSI model']]
    ],
    '클라우드': [
      ['IaaS', 'A cloud service model where you rent infrastructure such as servers, storage and networks'],
      ['PaaS', 'A cloud service model that also provides the platform needed to build and run apps'],
      ['SaaS', 'A cloud service model where finished software is used directly over the internet'],
      ['Public cloud', 'A model where many customers share the resources of a cloud provider'],
      ['Private cloud', 'A cloud environment dedicated to a single organization'],
      ['Hybrid cloud', 'Using on-premises servers or a private cloud together with a public cloud'],
      ['Virtual machine', 'A virtual computer that runs its own operating system on top of a hypervisor', ['VM']],
      ['Hypervisor', 'Software that creates and manages several virtual machines on one physical server'],
      ['Container', 'A unit that packages an app with its runtime and runs it while sharing the OS kernel'],
      ['Docker image', 'A read-only template used to create containers'],
      ['Kubernetes', 'An orchestration tool that automates deploying, scaling and managing containers', ['k8s']],
      ['Auto scaling', 'A feature that automatically adds or removes servers based on demand', ['Autoscaling']],
      ['Load balancer', 'A device or service that spreads incoming requests across several servers'],
      ['Object storage', 'Storage that saves files as objects with a unique key and metadata', ['S3']],
      ['IAM', 'A cloud service that manages access permissions by user and role', ['Identity and Access Management']],
      ['Shared responsibility model', 'The principle that the cloud provider and the customer split security duties'],
      ['Serverless', 'Running code only when an event happens, without managing servers'],
      ['CDN', 'A network that caches content on servers close to users for fast delivery']
    ],
    '데이터베이스': [
      ['Primary key', 'A key that uniquely identifies each row in a table', ['PK']],
      ['Foreign key', 'A key that references the primary key of another table to link tables', ['FK']],
      ['Normalization', 'A design process that splits tables to reduce duplicated data'],
      ['Transaction', 'A unit of work that must either fully succeed or be fully undone'],
      ['ACID', 'Atomicity, consistency, isolation and durability that a transaction must guarantee'],
      ['Index', 'A separately sorted data structure on column values that speeds up searches'],
      ['SQL', 'The standard language for defining, querying and changing relational databases'],
      ['DDL', 'Commands such as CREATE, ALTER and DROP that define data structures'],
      ['DML', 'Commands such as SELECT, INSERT, UPDATE and DELETE that work with data'],
      ['DCL', 'Commands such as GRANT and REVOKE that give and take away privileges'],
      ['Join', 'Combining two or more tables through a common column in a query'],
      ['View', 'A virtual table built from one or more tables'],
      ['Commit', 'A command that makes the changes of a transaction permanent'],
      ['Rollback', 'A command that undoes the changes of a transaction and restores the previous state'],
      ['NoSQL', 'A database that stores data as documents, key-value pairs and more, without a fixed table schema'],
      ['SQL injection', 'An attack that slips SQL into user input to manipulate the database', ['SQLi']],
      ['Prepared Statement', 'Running SQL with its structure and the input kept apart to block injection attacks'],
      ['Backup', 'Copying data to another place in case of failures or incidents']
    ],
    '정보보안': [
      ['Confidentiality', 'The security goal that only authorized people can see the information'],
      ['Integrity', 'The security goal that information is not changed without permission'],
      ['Availability', 'The security goal that information and services can be used whenever needed'],
      ['Authentication', 'The process of verifying that users are who they claim to be', ['AuthN']],
      ['Authorization', 'Deciding which resources an authenticated user is allowed to access', ['AuthZ']],
      ['Multi-factor authentication', 'Verifying identity with two or more factors, such as a password plus an OTP or biometrics', ['MFA', '2FA']],
      ['Symmetric-key encryption', 'Encryption that uses the same key to encrypt and decrypt (e.g. AES)', ['Symmetric encryption']],
      ['Public-key encryption', 'Encrypting with a public key and decrypting with a private key (e.g. RSA)', ['Asymmetric encryption']],
      ['Hash function', 'A one-way function that turns input of any length into a fixed-length value', ['Hash']],
      ['Digital signature', 'Signing with a private key to prove the author and prevent tampering'],
      ['Phishing', 'An attack that pretends to be a trusted organization to steal accounts or personal data'],
      ['Ransomware', 'Malware that encrypts files and demands payment to unlock them'],
      ['DDoS', 'An attack that floods a service with traffic from many devices to knock it offline'],
      ['XSS', 'An attack that injects a malicious script into a web page so it runs in other users\' browsers', ['Cross-site scripting']],
      ['Principle of least privilege', 'Giving users and programs only the permissions they truly need', ['Least privilege']],
      ['Zero trust', 'A security model that verifies every access every time, whether inside or outside the network'],
      ['Vulnerability', 'A weakness in a system that an attacker can exploit'],
      ['Social engineering', 'Attacks that exploit human psychology and mistakes rather than technology']
    ]
  };

  // SQLD(SQL 개발자) 시험 범위: 데이터베이스 분야에 이어 붙인다 (자격증 표시 'SQLD')
  // [한글 용어, 한글 설명, 한글 별칭, 영어 용어, 영어 설명, 영어 별칭]
  var SQLD = [
    ['엔터티', '업무에 필요하고 관리해야 할 정보를 모은 집합 (예: 고객, 주문)', ['엔티티', 'Entity'], 'Entity', 'A set of information the business needs to manage, such as Customer or Order'],
    ['속성', '엔터티를 이루는, 더 이상 나눌 수 없는 정보 단위', ['Attribute'], 'Attribute', 'The smallest unit of information that makes up an entity'],
    ['식별자', '엔터티 안에서 각 인스턴스를 하나씩 구분해 주는 속성', ['Identifier'], 'Identifier', 'The attribute that tells each instance of an entity apart'],
    ['반정규화', '성능을 위해 일부러 중복을 허용하거나 테이블을 합치는 기법', ['역정규화', 'Denormalization'], 'Denormalization', 'Deliberately allowing duplication or merging tables to improve performance'],
    ['GROUP BY', '같은 값을 가진 행을 묶어 그룹별로 집계하는 절', ['그룹바이'], 'GROUP BY', 'A clause that groups rows with the same values so they can be aggregated per group'],
    ['HAVING', 'GROUP BY로 묶은 그룹에 조건을 거는 절', ['해빙'], 'HAVING', 'A clause that filters the groups created by GROUP BY'],
    ['윈도우 함수', '행을 줄이지 않고 RANK, ROW_NUMBER처럼 행 사이 순위나 누계를 계산하는 함수', ['분석함수', 'Window Function'], 'Window function', 'Functions such as RANK and ROW_NUMBER that compute rankings or running totals without collapsing rows', ['Analytic function']],
    ['서브쿼리', 'SQL 문 안에 들어 있는 또 다른 SELECT 문', ['부질의', 'Subquery'], 'Subquery', 'A SELECT statement placed inside another SQL statement'],
    ['UNION ALL', '두 조회 결과를 중복 제거 없이 그대로 합치는 집합 연산자', ['유니온올'], 'UNION ALL', 'A set operator that combines two query results without removing duplicates'],
    ['NVL', 'NULL이면 지정한 다른 값으로 바꿔 주는 함수', ['ISNULL'], 'NVL', 'A function that replaces NULL with a value you specify', ['ISNULL']],
    ['계층형 질의', 'START WITH와 CONNECT BY로 부모-자식 관계의 데이터를 조회하는 방법', ['CONNECT BY', '계층쿼리'], 'Hierarchical query', 'Querying parent-child data with START WITH and CONNECT BY', ['CONNECT BY']],
    ['옵티마이저', 'SQL을 가장 효율적으로 실행할 방법을 정하는 DBMS 구성 요소', ['Optimizer'], 'Optimizer', 'The DBMS component that decides the most efficient way to run a SQL statement'],
    ['실행 계획', 'SQL을 어떤 순서와 방식으로 처리할지 보여 주는 처리 절차', ['실행계획', 'Execution Plan'], 'Execution plan', 'The step-by-step procedure showing how and in what order a SQL statement will be processed'],
    ['카디널리티', '관계에서 한쪽 인스턴스 하나에 대응하는 다른 쪽 인스턴스의 수 (1:1, 1:N 등)', ['Cardinality'], 'Cardinality', 'In a relationship, how many instances on one side match one instance on the other (1:1, 1:N and so on)'],
    ['슈퍼타입', '여러 서브타입이 공통으로 가진 속성을 모아 둔 상위 엔터티', ['Supertype'], 'Supertype', 'A parent entity that holds the attributes several subtypes have in common'],
    ['CASE 표현식', '조건에 따라 다른 값을 돌려주는 SQL의 IF-THEN-ELSE', ['CASE', 'CASE문'], 'CASE expression', 'SQL\'s IF-THEN-ELSE that returns different values depending on conditions', ['CASE']],
    ['TRUNCATE', '테이블 구조는 남기고 모든 행을 빠르게 지우는 DDL 명령', ['트렁케이트'], 'TRUNCATE', 'A DDL command that quickly removes every row while keeping the table structure'],
    ['ROLLUP', 'GROUP BY에서 소계와 총계를 단계적으로 함께 구하는 함수', ['롤업'], 'ROLLUP', 'A GROUP BY function that also produces subtotals and a grand total step by step']
  ];

  // 리눅스 명령어: 기본 분야가 아니라 '리눅스' 분야를 추가하면 생기는 선택 문제 (건물: 서버 농장)
  // [명령어, 한글 설명, 영어 설명]
  var LINUX = [
    ['ls', '디렉터리 안의 파일과 폴더 목록을 보여 주는 명령', 'Lists the files and folders in a directory'],
    ['cd', '작업 디렉터리를 옮기는 명령', 'Changes the current working directory'],
    ['pwd', '지금 있는 디렉터리의 전체 경로를 보여 주는 명령', 'Prints the full path of the current directory'],
    ['mkdir', '새 디렉터리를 만드는 명령', 'Creates a new directory'],
    ['rm', '파일이나 디렉터리를 지우는 명령', 'Removes files or directories'],
    ['cp', '파일이나 디렉터리를 복사하는 명령', 'Copies files or directories'],
    ['mv', '파일을 옮기거나 이름을 바꾸는 명령', 'Moves or renames files'],
    ['cat', '파일 내용을 화면에 출력하는 명령', 'Prints the contents of a file to the screen'],
    ['grep', '파일이나 출력에서 특정 문자열·패턴이 들어 있는 줄을 찾는 명령', 'Finds lines that match a string or pattern in files or output'],
    ['chmod', '파일의 읽기·쓰기·실행 권한을 바꾸는 명령', 'Changes the read, write and execute permissions of a file'],
    ['chown', '파일의 소유자와 그룹을 바꾸는 명령', 'Changes the owner and group of a file'],
    ['sudo', '관리자(root) 권한으로 명령을 실행하는 명령', 'Runs a command with administrator (root) privileges'],
    ['ps', '실행 중인 프로세스 목록을 보여 주는 명령', 'Shows the list of running processes'],
    ['kill', '프로세스 번호(PID)로 신호를 보내 프로세스를 끝내는 명령', 'Sends a signal to a process by its PID, usually to stop it'],
    ['tail', '파일의 끝부분을 보여 주고, -f를 붙이면 로그를 실시간으로 따라가는 명령', 'Shows the end of a file; with -f it follows a log in real time'],
    ['ssh', '암호화된 연결로 원격 서버에 접속하는 명령', 'Connects to a remote server over an encrypted channel'],
    ['find', '이름·크기·수정 시간 같은 조건으로 파일을 찾는 명령', 'Finds files by conditions such as name, size or modification time'],
    ['df', '디스크(파일 시스템)의 사용량과 남은 공간을 보여 주는 명령', 'Shows disk (file system) usage and free space']
  ];

  var PREFIX = { '네트워크': 'net', '클라우드': 'cld', '데이터베이스': 'db', '정보보안': 'sec' };
  var BANK = [];
  Object.keys(RAW).forEach(function (subject) {
    RAW[subject].forEach(function (q, i) {
      var en = (EN[subject] || [])[i] || null;
      BANK.push({ id: 'b-' + PREFIX[subject] + '-' + (i + 1), subject: subject, term: q[0], desc: q[1], alias: q[2] || [],
        en: en ? { term: en[0], desc: en[1], alias: en[2] || [] } : null });
    });
  });
  // SQLD: 기존 데이터베이스 문제 번호(1~18) 다음부터 (기존 진행 기록은 그대로)
  SQLD.forEach(function (q, i) {
    BANK.push({ id: 'b-db-' + (19 + i), subject: '데이터베이스', cert: 'SQLD', term: q[0], desc: q[1], alias: q[2] || [],
      en: { term: q[3], desc: q[4], alias: q[5] || [] } });
  });
  // 리눅스: 선택 분야 (분야 목록에 '리눅스'가 있을 때만 출제)
  LINUX.forEach(function (q, i) {
    BANK.push({ id: 'b-lnx-' + (i + 1), subject: '리눅스', optional: true, term: q[0], desc: q[1], alias: [],
      en: { term: q[0], desc: q[2], alias: [] } });
  });
  BANK.OPTIONAL_SUBJECTS = ['리눅스'];

  window.BANK = BANK;
})();
