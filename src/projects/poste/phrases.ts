export const topics = ['night', 'ordered', 'slow'] as const
export type Topic = typeof topics[number]
export type State = Record<Topic, boolean> & {
  topic: Topic
  letter: number | null
  recent: number
}

export const initial: State = {
  night: false, ordered: false, slow: false,
  topic: 'night', letter: null, recent: 0,
}

const brief = '在海边小邮局挑一封旅人的来信，拆开读，收藏喜欢的信。'

export const labels = {
  night: { name: '光线', choices: ['晴天', '入夜'] },
  ordered: { name: '挑信', choices: ['散放', '按日期'] },
  slow: { name: '读信', choices: ['整封', '逐段'] },
} as const

export const phrases = {
  night: [
    '窗外是晴天，窗框的影子斜斜落在桌上。',
    '海边已经入夜，只留一盏灯照着信，桌角没入夜色。',
  ],
  ordered: [
    '让信随手散在桌上，我想凭邮票和字迹挑一封。',
    '像翻邮局的收信簿，按日期排好，让我顺着日子找。',
  ],
  slow: [
    '把信纸摊开，让我一口气读完。',
    '像有人坐在对面慢慢讲，我点一下，他才继续。',
  ],
} as const

export function compose(state: State) {
  return [brief, ...topics.map(topic => phrases[topic][Number(state[topic])])].join('\n')
}

// Looking at a sentence reveals its subject, without applying the other wording.
export function focusTopic(state: State, topic: Topic): State {
  const letter = { night: state.letter, ordered: null, slow: state.recent }[topic]
  return { ...state, topic, letter }
}

export function openLetter(state: State, letter: number | null): State {
  return { ...state, letter, recent: letter ?? state.recent, topic: letter === null ? 'ordered' : 'slow' }
}
