// Week 4-5 placeholder: live eSewa arrives in Week 6. Until then payments run in demo (simulated) mode.
const isLive = () => false;
const notYet = () => { throw new Error('eSewa live payments are added in Week 6'); };
module.exports = { isLive, buildForm: notYet, verifyData: notYet, sign: notYet, parseAmount: notYet, productCode: () => 'EPAYTEST' };
