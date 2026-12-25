// The six pages of the made-up shop, all that the small AI knows. t = the sentence as it answers it, mark = the fact in it (underlined),
// line = the same fact as it stands on the sheet, k = words people use when they ask for it, need = one of these words must be in the question.
export const PAGES = [
  { id: "returns", name: "Returns", lines: [
    { id: "ret30", t: "You can send anything back within 30 days.", mark: "30 days", line: "within 30 days", k: "return returns send back how long time days deadline not fit fits change mind order item anything bought shoes" },
    { id: "retlabel", t: "The label for the way back is free.", mark: "free", line: "label is free", k: "return label print cost costs pay fee postage send back way" },
    { id: "retbox", t: "Shoes must be clean and in their box.", mark: "in their box", line: "clean, in the box", k: "return worn dirty wear outside original box packaging condition used" },
    { id: "retsale", t: "Sale items can be swapped, but not paid back.", mark: "swapped", line: "sale: swap only", k: "sale reduced discounted items refund swap exchange" },
    { id: "retbroken", t: "If something arrives broken, we send a new one the same day.", mark: "the same day", line: "broken: new one", k: "arrived arrives broken damaged defect faulty replacement wrong item shoes torn" } ] },
  { id: "delivery", name: "Delivery", lines: [
    { id: "del3pm", t: "Orders before 3 pm leave the same day.", mark: "before 3 pm", line: "before 3 pm: today", k: "when sent leave leaves ship shipped dispatch today cut off order same day" },
    { id: "deldays", t: "Delivery takes 2 to 4 days.", mark: "2 to 4 days", line: "2 to 4 days", k: "how long delivery deliver shipping takes arrive arrives parcel package days fast quick time soon" },
    { id: "delfree", t: "Delivery is free from $50. Below that it costs $5.", mark: "free from $50", line: "free from $50", k: "delivery shipping ship cost costs price free fee much pay" },
    { id: "deleurope", t: "We deliver inside Europe only.", mark: "Europe", line: "Europe only", k: "deliver delivery ship shipping country countries abroad international world where bangladesh india usa america canada australia asia africa germany france spain italy" },
    { id: "deladdress", t: "You can change the address until the parcel leaves.", mark: "until the parcel leaves", line: "until it leaves", k: "change wrong delivery address moved street my" } ] },
  { id: "gift", name: "Gift cards", lines: [
    { id: "giftexpire", t: "Gift cards start at $10 and never expire.", mark: "never expire", line: "never expire", k: "gift card cards voucher expire expires valid how long minimum smallest run out after years" },
    { id: "gift3", t: "You can use up to 3 cards for one order.", mark: "3 cards", line: "up to 3 cards", k: "gift card cards voucher use two three several many combine together once more than one three four five" },
    { id: "giftcash", t: "A gift card can't be turned into money.", mark: "can't be turned into money", line: "no money for it", k: "gift card voucher cash money out exchange refund sell" },
    { id: "giftlost", t: "A lost card can be blocked with its receipt.", mark: "with its receipt", line: "lost: bring receipt", k: "gift card voucher lost stolen blocked block receipt" } ] },
  { id: "payment", name: "Payment", lines: [
    { id: "payways", t: "You can pay by card, PayPal or bank transfer.", mark: "card, PayPal or bank transfer", line: "card, PayPal, bank", k: "pay payment methods ways credit debit card visa paypal bank transfer how accept" },
    { id: "pay5", t: "After a return your money is back in 5 days.", mark: "5 days", line: "back in 5 days", k: "money back refund refunded when get paid return returned account how long days" },
    { id: "paymember", t: "Members pay 10% less on every order.", mark: "10% less", line: "members −10%", k: "member members membership discount less save percent cheaper code off loyalty" },
    { id: "paylater", t: "You pay when the parcel leaves, not before.", mark: "when the parcel leaves", line: "pay when it leaves", k: "pay charged charge taken when before order later" },
    { id: "pay3", t: "From $100 you can pay in 3 parts.", mark: "3 parts", line: "3 parts from $100", k: "pay parts installments instalments monthly split rates months" } ] },
  { id: "warranty", name: "Warranty", lines: [
    { id: "war2", t: "Shoes have a warranty of 2 years.", mark: "2 years", line: "2 years", k: "warranty guarantee shoes how long years broke break broken after months year" },
    { id: "warsole", t: "Soles that come off are repaired for free.", mark: "for free", line: "soles: free repair", k: "sole soles came come off loose glue repair fix" },
    { id: "warwear", t: "Normal wear is not part of the warranty.", mark: "not part of the warranty", line: "not normal wear", k: "warranty normal wear worn scratches used cover covered" },
    { id: "war10", t: "A repair takes about 10 days.", mark: "10 days", line: "about 10 days", k: "repair repaired fix fixed how long takes days shoes time" } ] },
  { id: "hours", name: "Hours", lines: [
    { id: "hourweek", t: "The shop is open Monday to Saturday, 10 am to 7 pm.", mark: "10 am to 7 pm", line: "10 am to 7 pm", k: "open opening hours shop store when time close closes monday tuesday wednesday thursday friday saturday evening late early today tomorrow" },
    { id: "hoursunday", t: "On Sunday the shop is closed.", mark: "closed", line: "Sunday: closed", k: "open sunday sundays weekend shop store", need: "sunday sundays weekend weekends" },
    { id: "hourphone", t: "The phone is answered until 6 pm.", mark: "until 6 pm", line: "phone until 6 pm", k: "phone call telephone reach talk number speak" },
    { id: "hourxmas", t: "On 24 and 31 December the shop closes at 2 pm.", mark: "2 pm", line: "24 and 31 Dec: 2 pm", k: "christmas eve december new year holiday holidays open", need: "christmas xmas december year years holiday holidays 24 31" } ] },
];
