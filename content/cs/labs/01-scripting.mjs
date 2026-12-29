export default [
  {
    id:'gemiddelde', lesson:'01-bash-h1-scripting', title:'Gemiddelde van getallen', type:'bash', script:'gemiddelde.sh',
    q:'Schrijf `gemiddelde.sh`. Het script krijgt één of meer gehele getallen als argument en toont het gemiddelde met 2 cijfers na de komma.\n\n- Zonder argumenten: toon `Gebruik: gemiddelde.sh getal...` op **stderr** en stop met exit code 1.\n- Gebruik `bc` voor de deling.',
    hints:['`$#` is het aantal argumenten, `"$@"` zijn alle argumenten.', 'Tel op met `(( som += getal ))`.', '`echo "scale=2; $som / $#" | bc`'],
    solution:String.raw`#!/bin/bash
if (( $# == 0 )); then
  echo "Gebruik: gemiddelde.sh getal..." >&2
  exit 1
fi
som=0
for getal in "$@"; do
  (( som += getal ))
done
echo "scale=2; $som / $#" | bc
`,
    tests:[
      { name:'drie getallen', args:'10 11 14', expect:{ out:'11.66', exit:0 } },
      { name:'één getal', args:'7', expect:{ out:'7.00' } },
      { name:'zonder argumenten', args:'', expect:{ out:'', err:'Gebruik', exit:1 } },
    ],
  },
]
