'use strict';
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = value => usd.format(Math.abs(value) < 0.005 ? 0 : value);
function difference(a, b, first, second) {
  const cents = Math.round(a * 100) - Math.round(b * 100);
  return cents === 0 ? 'Equal cost' : (cents < 0 ? first : second) + ' costs ' + money(Math.abs(cents) / 100) + ' less';
}
const calculations = {
  loan(principal, apr) {
    const r = apr / 1200;
    return [60, 72].map(months => {
      const payment = r ? principal * r / (1 - (1+r)**(-months)) : principal / months;
      return months + ' months · ' + money(payment) + '/mo · ' + money(payment * months - principal) + ' interest';
    });
  },
  family(limit, ...costs) {
    const total = costs.reduce((a,b) => a+b, 0);
    return ['Monthly total ' + money(total), 'Budget remaining ' + money(limit - total)];
  },
  used(price, extra, rate) {
    const max = price - extra / (1 + rate/100);
    return [max < 0 ? 'Extra costs exceed the entire taxed price of B.' : 'Break-even price for A ' + money(max)];
  },
  space(gap, trips, years) {
    return [money(gap / (trips * years)) + ' per outing over ' + (trips * years).toLocaleString('en-US') + ' trips'];
  },
  insurance(premium, months) {
    return ['Monthly equivalent ' + money(premium/months), 'Annual equivalent ' + money(premium*12/months)];
  },
  repair(a, pack, labor, shipping, diagnosis) {
    const b = pack + labor + shipping + diagnosis;
    return ['Bid B total ' + money(b), difference(a,b,'Bid A','Bid B')];
  },
  delay(discount, daily) {
    const days = Math.floor(Math.round(discount*100) / Math.round(daily*100));
    return ['Full rental days covered ' + days, 'Cost on day ' + (days+1) + ' reaches ' + money((days+1)*daily)];
  },
  charge(kwh, share, home, publicRate) {
    const cents = (home * (100-share) + publicRate * share) / 100;
    return [cents.toFixed(2) + '¢ per kWh blended', money(kwh*cents/100) + ' per month'];
  },
  fsd(fee, days) {
    return [money(fee/days) + ' per day of use', money(fee*12) + ' for 12 months'];
  },
  equity(paid, sale, payoff) {
    return [(paid >= sale ? 'Depreciation ' : 'Gain ') + money(Math.abs(paid-sale)),
      (sale >= payoff ? 'Equity ' : 'Payoff shortfall ') + money(Math.abs(sale-payoff))];
  },
  lease(signing, monthly, fees, down, payment, payoff, proceeds) {
    if (signing < monthly) return ['Include the first monthly payment in the signing amount.'];
    const lease = signing + 35*monthly + fees;
    const cash = down + 36*payment + payoff;
    return ['Lease ' + money(lease) + ' · Buy ' + money(cash-proceeds),
      cash < lease ? 'Buying costs less even at zero resale.' : 'Break-even sale price ' + money(cash-lease),
      difference(lease,cash-proceeds,'Leasing','Buying')];
  },
  ownership(rate, ins3, insY, resale3, resaleY) {
    const sedan = 36990 + 3000 + 600*24*rate/100 + 60*ins3 - resale3;
    const crossover = 39990 + 3500 + 600*26*rate/100 + 60*insY - resaleY;
    return ['Model 3 ' + money(sedan) + ' · Model Y ' + money(crossover),
      difference(sedan,crossover,'Model 3','Model Y')];
  }
};
for (const panel of document.querySelectorAll('[data-tool]')) {
  const inputs = [...panel.querySelectorAll('input,select')];
  const defaults = inputs.map(el => el.value);
  const output = panel.querySelector('output');
  function update() {
    const invalid = inputs.find(el => !el.validity.valid);
    output.textContent = invalid ? invalid.labels[0].textContent.trim() + ' — ' + invalid.validationMessage :
      calculations[panel.dataset.tool](...inputs.map(el => Number(el.value))).join('\n');
  }
  panel.addEventListener('input', update);
  panel.querySelector('button').addEventListener('click', () => {
    inputs.forEach((el,i) => { el.value = defaults[i]; });
    update();
  });
  update();
  panel.hidden = false;
}
const filters = document.querySelector('#filters');
if (filters) {
  const cards = [...document.querySelectorAll('.card')];
  const buttons = [...filters.querySelectorAll('button')];
  const search = filters.querySelector('input');
  const clear = document.querySelector('#clear');
  let topic = 'All';
  function filter() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    let n = 0;
    for (const card of cards) {
      const text = (card.textContent + ' ' + card.pathname.replace(/-/g,' ')).toLowerCase();
      card.hidden = (topic !== 'All' && topic !== card.dataset.topic) || !words.every(word => text.includes(word));
      if (!card.hidden) n++;
    }
    document.querySelector('#count').textContent = n ? n + (n === 1 ? ' guide' : ' guides') : 'No guides match. Try another topic or search.';
    clear.hidden = n > 0;
  }
  buttons.forEach(button => button.addEventListener('click', () => {
    topic = button.textContent;
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b === button)));
    filter();
  }));
  search.addEventListener('input', filter);
  clear.addEventListener('click', () => {
    search.value = '';
    buttons[0].click();
    search.focus();
  });
  filters.hidden = false;
  filter();
}
const contents = document.querySelector('.contents');
if (contents && matchMedia('(max-width: 850px)').matches) contents.open = false;
const menu = document.querySelector('.mobile');
document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
for (const img of document.querySelectorAll('figure img')) {
  const hide = () => { img.closest('figure').hidden = true; };
  img.addEventListener('error', hide);
  if (img.complete && !img.naturalWidth) hide();
}
