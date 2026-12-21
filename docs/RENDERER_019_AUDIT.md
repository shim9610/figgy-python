# Figgy 0.19 통합 점검

## 2026년 12월 21일

figgyplot 0.4.1에 [차트 갤러리](CHART_GALLERY.md), 실습 노트북과 새 패키지
소개문을 포함한다. 이전 0.4.0은 TestPyPI에만 올렸다. 아래 검증 기록은
0.4.0에서 측정한 결과다.

figgyplot 0.4.0의 [빌드 커밋](https://github.com/shim9610/figgy-python/commit/1f00d2479d18394fdd7228f7e3179f0341a0e588)은
네이티브와 Jupyter WASM에 렌더러 0.19.8과 모델 0.13.4를 사용한다.
[PR #23 검사](https://github.com/shim9610/figgy-python/actions/runs/50799070161)에서
테스트 2,593건이 통과했다. [TestPyPI](https://github.com/shim9610/figgy-python/actions/runs/50803089809)에서
휠 74개와 소스 배포본 1개를 검증하고 9개 환경에서 설치를 확인했다.

[차트 갤러리](CHART_GALLERY.md)는 공개 그리기 메서드 47개의 입력과 결과를
보여 준다. Linux에서 47개 예제를 네이티브와 JupyterLab에서 각각 실행해
PNG, SVG, PDF를 출력했다. JupyterLab에서는 제목 변경 후 브라우저와
커널에 같은 제목이 반영되는지 확인하고 SVG와 PDF의 페이지 크기를 검사했다.
[예제 노트북](../examples/interactive.ipynb)에서는 파장 라벨 위치를 수정한 뒤
SVG, PDF와 프로젝트를 저장하고 다시 열었다.
[혼합 패널 예제](RENDERER_019.md#meshes-and-scientific-diagrams)는
[Figgy #720](https://github.com/shim9610/figgy/issues/720)을 피하도록
숫자 X축 패널을 먼저 만든 뒤 화면 배치를 변경한다.

이하 항목은 당시 개발 버전으로 측정한 기록이다.

## 2026년 11월 24일

네이티브와 Jupyter WASM을 Figgy `81bf14f`로 맞췄다. 서브플롯 인셋의
확대 표시선이 올바른 부모에 그려지는 수정과 패널을 가로지르는 주석,
작은 인셋이 있는 문서의 그리기 수정이 포함된다. 극좌표 막대에서는
맞춤 시 반지름 라벨의 각도와 생략할 안쪽 라벨 수를 선택하며, 저장된
각도·개수와 명시적 숫자 포맷을 유지한다.
[Figgy #424](https://github.com/shim9610/figgy/pull/424)

## 2026년 11월 23일

이 시점의 Python PR #23은 네이티브와 Jupyter WebAssembly(WASM)에
Figgy 커밋 `5eafcee`를 사용했다. Figgy #412의 달력 눈금 중복, Grotrian
화살표 교차, Feynman 외부 라벨 배치 수정이 포함된다.
[Python PR #23](https://github.com/shim9610/figgy-python/pull/23) · [Figgy #412](https://github.com/shim9610/figgy/pull/412)

Gantt 진행률과 행 표시 범위, 워터폴 연결선, 전이 파장 라벨, 편집기
인셋 추가를 검증했다. 로컬에서 차트·출력 회귀 208개, 편집기·MCP 87개,
실제 데스크톱·Jupyter 조작 4개가 통과했다. 커밋 `241a199`의
GitHub Actions 작업 8개도 모두 통과했다. [CI 실행](https://github.com/shim9610/figgy-python/actions/runs/45091232854)

이전 Figgy 모델에서는 인셋의 부모가 서브플롯이면 확대 영역 표시선이
첫 패널에 그려졌다. Python 없이 `Config::inset_marker_parts`로 재현했고,
이후 Figgy #416에서 수정됐다. [Figgy #414](https://github.com/shim9610/figgy/issues/414) · [Figgy #416](https://github.com/shim9610/figgy/pull/416)

이전 기록의 혼합 서브플롯 검증 오류는 Figgy #330에서 수정됐다.
레이더 첫 선택에서 무관한 선택 커널을 기다리던 동작은 Figgy #332에서
수정됐다. 아래의 300초 측정은 두 수정 이전의 결과다.
[Figgy #330](https://github.com/shim9610/figgy/pull/330) · [Figgy #332](https://github.com/shim9610/figgy/pull/332)

사용법은 [Python API 안내](RENDERER_019.md)에서 확인할 수 있다.
PyPI 배포는 Figgy 0.19 정식 릴리스와 해당 패키지 버전 고정 이후에 진행한다.
[배포 절차](PUBLISHING.md)

## 2026년 11월 18일 이전 기록

Python PR [#23](https://github.com/shim9610/figgy-python/pull/23)에서 누락됐던
차트 편집 API, 프리셋 적용, 값 라벨 포맷과 SVG/PDF 인쇄 크기를 수정했다.

당시 네이티브 렌더러·모델과 WASM은
[`f5f611c4532b037f8c3b3087fab22a9f47852343`](https://github.com/shim9610/figgy/commit/f5f611c4532b037f8c3b3087fab22a9f47852343)를 사용했다.
이 커밋에는 상위 이슈 #308, #309, #318, #321, #322의 수정이 들어 있다. 에너지 라벨 선택도
임시 메타데이터 우회 처리를 제거하고 공개 `selection_details()`를 사용한다.
WASM과 native 릴리스 빌드 및 자산·배포 사전 검사 110개를 통과했다.
브라우저는 source 공유 준위 선·전이·라벨의 선택도 공개 API로 재검증했다.
당시 Figgy manifest의 버전은 renderer 0.18.1과 model 0.12.1이었다.

### 11월 18일 추가 점검

이전의 기본 회귀 통과 수는 실제 마우스 조작 전체를 검증했다는 뜻이 아니다.
편의 API, 편집기 입력 경로, 출력·데이터 보존을 구분해서 확인한다.

- 에너지 준위와 Feynman 다이어그램에 ID 기반 행 편집 핸들을 추가했다.
  라벨·서식·위치·전이 끝점·입자 종류·선 굽힘·정점 마커·운동량 화살표를
  편집하며, setter는 선택한 핸들을 반환한다. 길이는 포인트 단위를 사용한다.
- 기본 스타일과 비어 있는 라벨을 직렬화하지 않은 모델도 편집기에서 수정할 수
  있게 했다. 공통 시리즈의 이름 입력란을 추가하고 `/`가 포함된 ID 검색을 고쳤다.
- 브라우저 선택 경로에 남아 있던 제거된 `set_picked_points()` 호출을 없애고,
  Feynman 클릭 결과의 `index`를 저장용 선택 필드로 변환한다. 같은 점의 재클릭
  선택 해제와 화면 배율에 따른 키보드 이동도 검사한다.
- 정점·전파선·값 라벨 드래그는 렌더러의 공개 이동 API로 처리한다.
  `sync()`는 편집 수락을 기다리고, GPU 화면 완료는 준비·출력 동작에서 기다린다.
- 브라우저 BoxPlot Fit과 전송 버퍼 해제 후 방향·누적 모드를 바꾼 notebook Fit을
  수정했다. 이미 보유한 통계와 공개 범위 맞춤 API를 사용한다.

추가 API 회귀는 source 공유 다이어그램 선택을 포함해 **41개 통과**했다.
실제 입력은 다음 묶음으로 나눠 확인했다.
서로 다른 실행과 재검증 결과이며 전체 편집기 검증으로 합산하지 않는다.

| 실제 입력 검사 | 통과 | 확인한 동작 |
| --- | --- | --- |
| 다이어그램·값 라벨 | 12 | 준위·정점·전파선·운동량 라벨과 선 굽힘 드래그, 되돌리기, 원본 보존 |
| 레코드 선택 | 6 | 준위·정점 클릭, 정점 이동, 같은 점 재클릭 선택 해제 |
| 지연 프레임·키보드 | 5 | GPU 프레임 대기 중 편집 수락, 제목 이동, 키보드 이동 |
| 설정·주석·radial 창 | 17 | 시리즈 이름, 마커·운동량 화살표, 주석 8종, radial 창 검사 |

설정·주석 묶음의 첫 실행에서 접힌 설정과 스크롤 메뉴의 가려진 항목을 클릭한
3개 테스트를 수정해 각각 재통과시켰다. 실제 native와 Jupyter 입력을 사용한다.
기존 막대·박스·radial 공통 조작 3개도 통과했지만, 브라우저 레이더의 첫 데이터
선택은 아래 #327 때문에 시간 제한을 넘었다. 실제 호스트 전체 묶음이 통과한
상태는 아니다. 현재 pin의 최종 기본 전체 회귀는 **1,823 통과 / 실패 0 /
201 건너뜀 / strict xfail 3**이다. 예상 실패 3개는 아래 #325이며,
건너뛴 호스트 검사를 통과한 것으로 세지 않는다. 자산·배포 사전 검사는
**110 통과**했다. 실행 로그·소스 해시는
[11월 18일 검증 자료](measurements/renderer-019-usability-audit-20261118.json)에 기록한다.

상위 WASM에서 준위 선·전이의 선택 정보 조회가 잘못된 분기로 들어가는 문제는
직접 재현해 영문 이슈 [figgy #321](https://github.com/shim9610/figgy/issues/321)에
보고했다. #318의 라벨 수정과는 별개의 선택 종류다. 이후 상위 수정이 반영되어
브라우저는 공개 API를 직접 호출한다. native도 공개
`energy_level_records`로 source 공유 시리즈의 레코드를 찾는다. 수치 원본 배열을
보관하지 않으며, 임시 브라우저 처리는 제거했다.

### 수정 범위

- **이름 기반 편집:** 공통 시리즈로 바뀐 막대·박스·레이더에 `series`, `cell`,
  `set_value_labels`, `decoration`, `set_plot_bounds`, 방향 전환과 초기화 API를
  연결했다. 범주·시리즈 ID로 편집하며 기존 데이터 컬럼을 재업로드하지 않는다.
  개별 레이더 spoke 라벨은 새 `Category.label_offset`에 연결했다.
- **값 라벨:** 렌더러의 공개 `format_labels`, `format_box_plot_labels`,
  `format_radar_labels`로 실제 값·중앙값·표본 수를 포맷한다. native는 필요한 값을
  GPU에서 일시적으로 읽으며 원본 배열을 보관하지 않는다. notebook은 전송 버퍼가
  있을 때 그 버퍼를 쓰고, 전송 완료 후에는 브라우저 GPU 데이터로 처리한다.
  형식 변경은 재계산하지만 색·스타일 편집은 사용자가 지정한 라벨 문자열을 유지한다.
- **프리셋:** 기존 `bounded` 토큰을 공통 시리즈와 소유 패널에 연결했다.
  원본 데이터·범주·축 범위는 유지하며 명시적 생성 인자가 프리셋보다 우선한다.
  스타일 추출·재적용에도 차트 종류별 스타일과 인치당 해상도에 따른 길이 변환이 적용된다.
  벡터용 역할·기본 스타일이 다른 차트 종류의 구조에 들어가던 문제도 막았다.
- **인쇄 크기:** 렌더러의 96 논리 픽셀/인치 출력을 Figure DPI에 맞춘다.
  SVG는 루트의 물리 크기를, PDF는 페이지와 내용을 함께 변환한다.
  배율은 출력 해상도를 바꾸며 페이지의 인치 크기는 유지한다. native 저장 창과
  notebook의 비동기 출력 모두 같은 규칙을 따른다.
- **호환성 검사:** 없어진 최상위 `categorical`, `boxplot`, `radar` 필드를 검사하던
  테스트를 공통 Config·SeriesConfig, 리소스 연결, 데이터 보존과 실제 출력 검사로
  이관했다. 새 모델이 지원하는 축 범위·범례 위치와 큰 글꼴도 검사한다.

### 당시 상위 렌더러에서 막힌 조합

일반 Cartesian 루트 옆에 배치한 혼합 서브플롯 22종을 추가 검사했다.
Native 등록·렌더링은 19종이 통과했고, `EnergyLevels`, `Ternary`, `Parallel`
3종은 해당 서브플롯 대신 루트 좌표계로 검증되어 거부된다. notebook 모델은
22종을 구성하지만, 이 3종은 실제 공개 WASM `set_config()` 호출에서도 같은
오류를 재현했다. 단독 차트는 정상이다.

[figgy #325](https://github.com/shim9610/figgy/issues/325)에 재현과 원인을
영문으로 보고했다. 이 3개 native 회귀는 해당 오류만 허용하는 strict xfail이며,
상위 수정 뒤에는 XPASS로 실패하도록 해 두었다. 루트 축을 바꾸는 우회는 하지 않는다.
정식 배포 조건에 이 조합의 재검증을 포함한다.

### 당시 브라우저 첫 GPU 선택 지연

현재 pin에서도 작은 레이더의 공개 `pick_data()`가 **300초 안에 완료되지 않음**을
재현했다. 아직 GPU 값 읽기에는 들어가지 않았고, 레이더와 무관한 violin·값 라벨
선택 파이프라인을 먼저 초기화했다. 교착으로 단정하지 않고 초기화 의존성과
측정 환경을 [figgy #327](https://github.com/shim9610/figgy/issues/327)에 보고했다.

Chromium 154 / Vulkan SwiftShader 소프트웨어 GPU에서의 측정이며 물리 GPU의
시간은 측정하지 않았다. native 레이더 선택은 통과했다. 이 브라우저 조합의 조작
검증은 상위 #299/#327 수정 뒤 다시 실행해야 한다.
[측정 자료](measurements/renderer-019-radar-first-pick-20261118.json)에 원본 결과의
해시와 대기 파이프라인을 기록한다.

### 11월 17일 실행 기준

| 검사 | 결과 | 범위 |
| --- | --- | --- |
| 최종 전체 회귀 | **1,740 통과 / 실패 0 / 179 건너뜀** | 기본 전체 실행; UI·외부 action 메타데이터 전용 검사는 별도 실행 |
| 0.19 호스트 묶음 | 20 통과 | 공통 상태 10개 + 실제 Jupyter 7개·native 창 3개 |
| 마지막 브라우저 변경 재검증 | 2 통과 | 상위 에너지 라벨 API 직접 사용, 버퍼 해제 후 사용자 지정 라벨 보존 |
| 기존 native 창 동작 | 2 통과 | 드래그·크기 변경·다시 열기·Python/UI PNG 일치 |
| 배포·자산·호스트 연동 사전 검사 | 109 통과 | workflow에 고정한 실제 maturin-action 메타데이터 포함 |

검사 범위는 서로 겹치므로 통과 수를 합산하지 않는다. 전체 회귀의 이전 결과는
1,437 통과 / 231 실패 / 177 건너뜀이었으며, 당시 자료는 Git 커밋 `449522a`에
남아 있다. 이번 결과와 소스·실행 로그 해시는
[기계 판독용 검증 자료](measurements/renderer-019-integration-audit-20261117.json)에 기록한다.

Linux X11/Xvfb·Mesa Vulkan과 실제 JupyterLab·Chromium WebGPU에서 검사했다.
실제 호스트 검사는 선택 정보, 테마 네 종류, 자동배치, 편집 후 출력과 페이지
크기를 확인한다. Windows/macOS 창과 물리 GPU 성능은 이번 검사 범위에 없다.

`figsize=(4, 3)`은 DPI 72·96·120·144와 배율 1·2에서 SVG/PDF 모두
**288 × 216 pt = 4 × 3 in**이다. subplot과 radial 페이지도 별도로 검사한다.

공통 차트의 재적용 코드는 `apply_settings(..., preserve_data=True)`로 원자적으로
설정을 적용한다. 대상의 과학 데이터와 바인딩을 유지하고 범주·토폴로지 불일치를
거부한다. 고급 모델의 코드가 항상 짧은 편의 API 호출로만 표현되는 것은 아니다.
재질의 미세한 grain은 GPU에 등록된 시리즈 ID를 seed로 사용하므로 독립 Figure의
픽셀 비교에서는 Flat 재질 또는 채널당 3/255 이하 오차를 사용하는 검사가 있다.

### NIST 입력

`read_nist(levels, lines=None)`는 CSV 경로·본문·텍스트 스트림·테이블을 읽고
configuration/term/J로 전이 끝점을 연결한다. 단위·수치 한정 기호·불확도·참고문헌을
보존한다. 표에 없는 준위의 전이는 기본적으로 오류이며 `unmatched='skip'`을
명시한 경우에만 제외 개수를 기록한다. URL 다운로드·단위 변환·전이 추론은 별도다.

| 실제 입력 | 준위 | 전이 | 이온화 한계 | 연결 누락 |
| --- | --- | --- | --- | --- |
| He I | 59 | 111 | 1 | 0 |
| Cu I | 35 | 69 | 1 | 0 |
| Ar I | 43 | 51 | 1 | 0 |

입력 원본은 [NIST 회귀 데이터](../tests/data/nist/README.md), 사용법은
[Python API 안내](RENDERER_019.md), 최종 배포 절차는 [PUBLISHING.md](PUBLISHING.md)를 따른다.
