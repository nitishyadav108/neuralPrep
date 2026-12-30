import { DSA,SQL } from './study.ts'
export const exercises=[
  {
    id:'plsql', track:SQL, language:'PL/SQL', label:'PL/SQL (Oracle)',title:'PL/SQL Practice',
    prompt:'The following PL/SQL block is intended to print the value of v_count. It doesn’t compile. Identify the issue and fix it.',
    code:"DECLARE\n  v_count NUMBER := 5;\nBEGIN\n  DBMS_OUTPUT.PUT_LINE(v_count)\nEND;\n/",
    example:"BEGIN\n  DBMS_OUTPUT.PUT_LINE('Hello');\nEND;\n/",
    hints:['Check the line before END. How does a PL/SQL statement finish?', 'PUT_LINE is a procedure call. Look immediately after its closing parenthesis.', 'Add a semicolon at the end of line 4. The slash submits the block in clients such as SQL*Plus.'],
    solution:'Add a semicolon after PUT_LINE(v_count). The statement inside BEGIN must end before END. With server output enabled, the block prints 5.',
    fixed:"DECLARE\n  v_count NUMBER := 5;\nBEGIN\n  DBMS_OUTPUT.PUT_LINE(v_count);\nEND;\n/",
    concepts:[['declare','DECLARE introduces local variables before BEGIN. Here v_count is a NUMBER initialized to 5.'],['number','NUMBER is an Oracle numeric type. The := operator assigns the value 5.'],['slash','The slash on its own line asks a SQL*Plus-style client to execute the buffered block.'],['output','DBMS_OUTPUT.PUT_LINE sends a line to the output buffer. A client must enable server output to display it.']]
  },
  {
    id:'arrays', track:DSA, language:'Java DSA', label:'Java DSA',title:'Array bounds',
    prompt:'This loop should add every value in the array. Why does it throw an exception after the last number?',
    code:'int[] values = {2, 4, 6};\nint sum = 0;\nfor (int i = 0; i <= values.length; i++) {\n  sum += values[i];\n}',
    example:'int[] values = {2, 4, 6};\nfor (int n : values) {\n  System.out.println(n);\n}',
    hints:['Which index holds 6?', 'An array of length 3 has indices 0, 1 and 2.', 'Check whether i should ever equal values.length.'],
    solution:'Replace <= with <. The last valid index is one less than the length. The sum will be 12.',
    fixed:'int[] values = {2, 4, 6};\nint sum = 0;\nfor (int i = 0; i < values.length; i++) {\n  sum += values[i];\n}',
    concepts:[['length','An array’s length is the number of elements. Indexing starts at 0, just as in JavaScript.'],['exception','Java throws ArrayIndexOutOfBoundsException when an index falls outside the array.']]
  }
]
export function answer(index:number,text:string,level:number){
  const exercise=exercises[index]
  const question=text.toLowerCase().replace(/\s+/g,' ').trim()
  if(/\b(show|give|reveal|provide) (me )?(the )?(solution|fix|corrected code)\b/.test(question)
    || /^(solution|fix it)[.!?]?$/.test(question))return exercise.solution+'\n\n'+exercise.fixed
  if(index===0 && /\bwhat (does (it|this|this block|the block) declare|is (being )?declared)\b/.test(question))
    return 'This block declares one local variable, v_count. Its type is NUMBER, and := gives it the starting value 5.'
  const concept=exercise.concepts.find(([term])=>new RegExp('\\b'+term+'\\b').test(question))
  if(concept)return concept[1]
  const hint=/\bhint(s)?\b|\bwhat[’']?s wrong\b|\bwhat is wrong\b|\bwhy (won[’']?t|doesn[’']?t) (this|it|the block)\b/.test(question)
  const related=[
    /\b(compil(e|ation)|semicolon|syntax error|put_line|end statement)\b/,
    /\b(index|bounds|out of range|last element)\b/
  ][index]
  if(hint||related.test(question))return exercise.hints[Math.min(level,2)]
  return 'The offline guide covers this example. Ask about '+exercise.concepts.map(([term])=>term).join(', ')+
    ' or request a hint. For other questions, choose Use Gemini and send your question there.'
}
