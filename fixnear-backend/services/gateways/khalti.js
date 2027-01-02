// Week 4-5 placeholder: live Khalti arrives in Week 6. Until then payments run in demo (simulated) mode.
const isLive = () => false;
const notYet = () => { throw new Error('Khalti live payments are added in Week 6'); };
module.exports = { isLive, initiate: notYet, lookup: notYet };
