/**
 * 用途：一道题的三种视图：教师看答案、学生作答、结果回看。
 * 同一个题干与选项只维护一份渲染逻辑，避免“教师端对、学生端错”的分叉。
 */
import type { Question } from '../../../shared/types';
import { MathText } from './MathText';
import { classNames } from '../utils';

const LETTERS = 'ABCDEFGHIJKLMNOP';

function normalize(value: string): string {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .toUpperCase();
}

function optionLetter(index: number): string {
  return LETTERS[index] ?? String(index + 1);
}

function isCorrectOption(question: Question, index: number): boolean {
  const option = question.options[index] ?? '';
  if (question.type === 'judge') {
    return normalize(option) === normalize(question.answer);
  }
  const letter = optionLetter(index);
  if (question.type === 'multiple') {
    return normalize(question.answer).replace(/[^A-Z]/g, '').includes(letter);
  }
  return normalize(question.answer) === letter;
}

function isSelectedOption(question: Question, index: number, value: string): boolean {
  if (!value) return false;
  const option = question.options[index] ?? '';
  if (question.type === 'judge') {
    return normalize(option) === normalize(value);
  }
  const letter = optionLetter(index);
  if (question.type === 'multiple') {
    return normalize(value).replace(/[^A-Z]/g, '').includes(letter);
  }
  return normalize(value) === letter;
}

function toggleMultiple(current: string, letter: string): string {
  const set = new Set(normalize(current).replace(/[^A-Z]/g, '').split(''));
  if (set.has(letter)) set.delete(letter);
  else set.add(letter);
  return [...set].sort().join('');
}

export interface QuestionBodyProps {
  question: Question;
  mode: 'studio' | 'practice' | 'result';
  value?: string;
  onChange?: (value: string) => void;
  showAnswer?: boolean;
}

export function QuestionBody({
  question,
  mode,
  value = '',
  onChange,
  showAnswer = false,
}: QuestionBodyProps) {
  const interactive = mode === 'practice';

  return (
    <div className="question-body">
      <div className="question-stem">
        <MathText text={question.stem} />
      </div>

      {question.type === 'short' ? (
        interactive ? (
          <div className="short-answer-area">
            <label className="sr-only" htmlFor={`answer-${question.id}`}>
              作答
            </label>
            <textarea
              id={`answer-${question.id}`}
              className="short-textarea"
              rows={5}
              value={value}
              onChange={(event) => onChange?.(event.target.value)}
              placeholder="写出关键步骤和最终结果；如果用到公式，可以直接写 LaTeX，例如 \\frac{1}{2}。"
            />
          </div>
        ) : (
          <div className="short-answer-tag">简答题 · 按关键步骤评分</div>
        )
      ) : (
        <div
          className="choice-list"
          role={interactive ? (question.type === 'multiple' ? 'group' : 'radiogroup') : undefined}
        >
          {question.options.map((option, index) => {
            const letter = optionLetter(index);
            const optionValue = question.type === 'judge' ? option : letter;
            const correct = isCorrectOption(question, index);
            const selected = isSelectedOption(question, index, value);
            const checked =
              question.type === 'multiple'
                ? isSelectedOption(question, index, value)
                : selected;

            if (interactive) {
              return (
                <label
                  key={`${question.id}-${index}`}
                  className={classNames('choice-row', 'is-interactive', checked && 'is-selected')}
                >
                  <input
                    className="choice-input"
                    type={question.type === 'multiple' ? 'checkbox' : 'radio'}
                    name={`q-${question.id}`}
                    checked={checked}
                    onChange={() => {
                      if (!onChange) return;
                      if (question.type === 'multiple') {
                        onChange(toggleMultiple(value, letter));
                      } else {
                        onChange(optionValue);
                      }
                    }}
                  />
                  {question.type !== 'judge' && <span className="choice-letter">{letter}</span>}
                  <span className="choice-text">
                    <MathText text={option} />
                  </span>
                </label>
              );
            }

            return (
              <div
                key={`${question.id}-${index}`}
                className={classNames(
                  'choice-row',
                  correct && 'is-correct',
                  selected && !correct && 'is-wrong',
                  selected && 'is-selected',
                )}
              >
                {question.type !== 'judge' && <span className="choice-letter">{letter}</span>}
                <span className="choice-text">
                  <MathText text={option} />
                </span>
                {correct && <span className="choice-mark">正确答案</span>}
                {selected && !correct && <span className="choice-mark is-wrong">你的选择</span>}
              </div>
            );
          })}
        </div>
      )}

      {showAnswer && (
        <details className="answer-details">
          <summary>查看参考答案与解析</summary>
          <div className="answer-panel">
            <div className="answer-row">
              <span className="answer-label">参考答案</span>
              <div>
                <MathText text={question.answer} />
              </div>
            </div>
            {question.rubric && (
              <div className="answer-row">
                <span className="answer-label">评分细则</span>
                <div>
                  <MathText text={question.rubric} />
                </div>
              </div>
            )}
            <div className="answer-row">
              <span className="answer-label">解析</span>
              <div>
                <MathText text={question.explanation} />
              </div>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
