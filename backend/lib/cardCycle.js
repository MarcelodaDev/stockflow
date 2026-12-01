// Billing-cycle attribution for credit cards: given a card's cut day and payment
// day, works out which cycle today falls in, when the next payment is due, and how
// many days of financing a purchase made today would get.
function calculateDates(card) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth();
    const currentDate = today.getDate();

    let lastCutDate;
    if (currentDate >= card.cut_day) {
        lastCutDate = new Date(currentYear, currentMonth, card.cut_day);
    } else {
        lastCutDate = new Date(currentYear, currentMonth - 1, card.cut_day);
    }

    const getPaymentDateForCut = (cutDate) => {
        if (card.payment_type === 'days_after') {
            const payDate = new Date(cutDate);
            payDate.setDate(payDate.getDate() + card.payment_day);
            return payDate;
        }
        const py = cutDate.getFullYear();
        let pm = cutDate.getMonth();
        if (card.payment_day < card.cut_day) pm += 1;
        return new Date(py, pm, card.payment_day);
    };

    let nextPaymentDate = getPaymentDateForCut(lastCutDate);
    if (today > nextPaymentDate) {
        let nextCutDateTemp = new Date(currentYear, currentMonth, card.cut_day);
        if (currentDate >= card.cut_day) {
            nextCutDateTemp = new Date(currentYear, currentMonth + 1, card.cut_day);
        }
        nextPaymentDate = getPaymentDateForCut(nextCutDateTemp);
    }

    const daysSinceCut = Math.floor(Math.abs(today - lastCutDate) / (1000 * 60 * 60 * 24));

    let nextCutDate = new Date(currentYear, currentMonth, card.cut_day);
    if (currentDate >= card.cut_day) {
        nextCutDate = new Date(currentYear, currentMonth + 1, card.cut_day);
    }
    const daysUntilNextCut = Math.ceil((nextCutDate - today) / (1000 * 60 * 60 * 24));

    const paymentIfBoughtToday = getPaymentDateForCut(nextCutDate);
    const financingDays = Math.ceil((paymentIfBoughtToday - today) / (1000 * 60 * 60 * 24));

    const formatStr = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    return {
        ...card,
        last_cut_date: formatStr(lastCutDate),
        next_payment_date: formatStr(nextPaymentDate),
        payment_if_bought_today: formatStr(paymentIfBoughtToday),
        financing_days: financingDays,
        days_since_cut: daysSinceCut,
        days_until_next_cut: daysUntilNextCut,
        recommendation_status: daysSinceCut <= 5 ? 'GREEN' : daysSinceCut <= 20 ? 'YELLOW' : 'RED',
    };
}

// An expense belongs to the current cycle if its estimated payment date falls on or
// before the card's next payment date. The one-day buffer absorbs timezone rounding
// in the stored date strings.
function debtForCurrentCycle(card, expenses) {
    const nextPay = new Date(card.next_payment_date).getTime();
    return expenses
        .filter((e) => e.card_id === card.id && e.is_paid === 0)
        .filter((e) => {
            if (!e.estimated_payment_date) return true;
            return new Date(e.estimated_payment_date).getTime() <= nextPay + 24 * 60 * 60 * 1000;
        })
        .reduce((sum, e) => sum + e.amount, 0);
}

module.exports = { calculateDates, debtForCurrentCycle };
