document.addEventListener("DOMContentLoaded", () => {
    // --- Configurações e Preços ---
    const CONFIG = {
        STORAGE_KEY: "overspeed_v3_state",
        DEBOUNCE_MS: 500,
        ACTIONS: {
            SET_TAB: "SET_TAB",
            TOGGLE_PART: "TOGGLE_PART",
            SET_RADIO: "SET_RADIO",
            MODIFY_COUNT: "MODIFY_COUNT",
            CLEAR_MODS: "CLEAR_MODS",
            TOGGLE_REPAIR: "TOGGLE_REPAIR",
            APPLY_PRESET: "APPLY_PRESET",
            CLEAR_CATEGORY: "CLEAR_CATEGORY",
            SET_DISCOUNT: "SET_DISCOUNT",
            RESET_ALL: "RESET_ALL"
        },
        TABS: {
            CAR: "carros",
            HELI: "heli",
            TRUCK: "caminhao"
        },
        PRICES: {
            PARTS: {
                carros: {
                    freio: 100000,
                    motor: 100000,
                    suspensao: 100000,
                    blindagem: 100000,
                    transmissao: 100000,
                    turbo: 100000
                },
                heli: {
                    freio: 125000,
                    motor: 125000,
                    suspensao: 125000,
                    blindagem: 125000,
                    transmissao: 125000,
                    turbo: 125000
                },
                caminhao: {
                    freio: 125000,
                    motor: 125000,
                    suspensao: 125000,
                    blindagem: 125000,
                    transmissao: 125000,
                    turbo: 125000
                }
            },
            REPAIR: 25000,
            MODIFICATION: 25000,
            XENON: {
                FULL: 50000,
                COLOR: 25000
            },
            NEON: {
                FULL: 125000,
                COLOR: 25000
            }
        }
    };

    const DOM_IDS = {
        tabs: {
            btnCar: "tab-btn-carros",
            btnHeli: "tab-btn-heli",
            btnTruck: "tab-btn-caminhao",
            contentCar: "tab-carros",
            contentHeli: "tab-heli",
            contentTruck: "tab-caminhao"
        },
        containers: {
            xenon: "container-xenon",
            neon: "container-neon",
            repair: "container-reparo",
            mods: "container-modificacao"
        },
        display: {
            total: "display-total",
            list: "lista-resumo",
            modCount: "display-mod",
            repairBtn: "btn-reparo",
            modPrice: "#container-modificacao .preco-unitario"
        },
        actions: {
            btnReset: "btn-zerar-total"
        },
        modal: {
            overlay: "modal-overlay",
            box: "modal-confirmacao",
            msg: "modal-mensagem",
            btnCancel: "modal-btn-cancelar",
            btnConfirm: "modal-btn-confirmar"
        },
        discounts: {
            5: "btn-desconto-5",
            10: "btn-desconto-10",
            15: "btn-desconto-15"
        }
    };

    const formatCurrency = (val) => new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(val);

    const formatK = (val) => `R$${val / 1000}K`;

    const debounce = (func, wait) => {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    };

    const Calculator = {
        calculate(state) {
            let subtotal = 0;
            const activeTab = state.activeTab;
            const currentVehicleData = state.vehicles[activeTab];
            const items = [];

            const selections = currentVehicleData.selections;
            const prices = CONFIG.PRICES.PARTS[activeTab];

            for (const [part, isSelected] of Object.entries(selections)) {
                if (isSelected && prices[part] !== undefined) {
                    subtotal += prices[part];
                    
                    let prefix = "carros";
                    if(activeTab === CONFIG.TABS.HELI) prefix = "heli";
                    if(activeTab === CONFIG.TABS.TRUCK) prefix = "caminhao";

                    const btnId = `btn-${prefix}-${part}`;
                    const btnElement = document.getElementById(btnId);
                    const label = btnElement ? btnElement.getAttribute("data-name") : part;
                    items.push(label);
                }
            }

            if (activeTab === CONFIG.TABS.CAR || activeTab === CONFIG.TABS.TRUCK) {
                if (currentVehicleData.xenon) {
                    subtotal += CONFIG.PRICES.XENON[currentVehicleData.xenon === "completo" ? "FULL" : "COLOR"];
                    items.push(`Xenon (${currentVehicleData.xenon === "completo" ? "Completo" : "Cor"})`);
                }
            }

            if (activeTab === CONFIG.TABS.CAR) {
                if (currentVehicleData.neon) {
                    subtotal += CONFIG.PRICES.NEON[currentVehicleData.neon === "completo" ? "FULL" : "COLOR"];
                    items.push(`Neon (${currentVehicleData.neon === "completo" ? "Completo" : "Cor"})`);
                }
            }

            if (currentVehicleData.repair) {
                subtotal += CONFIG.PRICES.REPAIR;
                items.push("Reparo");
            }

            if (currentVehicleData.modCount > 0) {
                subtotal += currentVehicleData.modCount * CONFIG.PRICES.MODIFICATION;
                items.push(`Modificações (x${currentVehicleData.modCount})`);
            }

            const discountValue = subtotal * state.discount;
            return {
                total: subtotal - discountValue,
                items: items,
                discountValue: discountValue
            };
        }
    };

    const UI = {
        init(store) {
            this.store = store;
            this.cacheDOM();
            this.setupInitialPrices();
            this.bindEvents();
            this.render(store.getState());
        },

        cacheDOM() {
            this.elements = {
                tabs: {
                    btnCar: document.getElementById(DOM_IDS.tabs.btnCar),
                    btnHeli: document.getElementById(DOM_IDS.tabs.btnHeli),
                    btnTruck: document.getElementById(DOM_IDS.tabs.btnTruck),
                    contentCar: document.getElementById(DOM_IDS.tabs.contentCar),
                    contentHeli: document.getElementById(DOM_IDS.tabs.contentHeli),
                    contentTruck: document.getElementById(DOM_IDS.tabs.contentTruck)
                },
                containers: {
                    xenon: document.getElementById(DOM_IDS.containers.xenon),
                    neon: document.getElementById(DOM_IDS.containers.neon)
                },
                display: {
                    total: document.getElementById(DOM_IDS.display.total),
                    list: document.getElementById(DOM_IDS.display.list),
                    modCount: document.getElementById(DOM_IDS.display.modCount),
                    repairBtn: document.getElementById(DOM_IDS.display.repairBtn),
                    modPrice: document.querySelector(DOM_IDS.display.modPrice)
                },
                actions: {
                    btnReset: document.getElementById(DOM_IDS.actions.btnReset)
                },
                modal: {
                    overlay: document.getElementById(DOM_IDS.modal.overlay),
                    box: document.getElementById(DOM_IDS.modal.box),
                    msg: document.getElementById(DOM_IDS.modal.msg),
                    btnCancel: document.getElementById(DOM_IDS.modal.btnCancel),
                    btnConfirm: document.getElementById(DOM_IDS.modal.btnConfirm)
                },
                discounts: {
                    5: document.getElementById(DOM_IDS.discounts[5]),
                    10: document.getElementById(DOM_IDS.discounts[10]),
                    15: document.getElementById(DOM_IDS.discounts[15])
                }
            };
        },

        setupInitialPrices() {
            const updatePrices = (category, prefix) => {
                Object.keys(CONFIG.PRICES.PARTS[category]).forEach(part => {
                    const btn = document.getElementById(`${prefix}${part}`);
                    if (btn) {
                        const name = btn.getAttribute("data-name");
                        const price = CONFIG.PRICES.PARTS[category][part];
                        btn.innerText = `${name} ${formatK(price)}`;
                    }
                });
            };

            updatePrices(CONFIG.TABS.CAR, "btn-carro-");
            updatePrices(CONFIG.TABS.HELI, "btn-heli-");
            updatePrices(CONFIG.TABS.TRUCK, "btn-caminhao-");

            this.updateFullTuningTexts();

            if (this.elements.display.modPrice) {
                this.elements.display.modPrice.innerText = `Cada modificação: ${formatCurrency(CONFIG.PRICES.MODIFICATION)}`;
            }
            this.elements.display.repairBtn.innerText = `Adicionar | ${formatK(CONFIG.PRICES.REPAIR)}`;

            document.getElementById("btn-xenon-completo").innerText = `Completo | ${formatK(CONFIG.PRICES.XENON.FULL)}`;
            document.getElementById("btn-xenon-cor").innerText = `Apenas Cor | ${formatK(CONFIG.PRICES.XENON.COLOR)}`;
            document.getElementById("btn-neon-completo").innerText = `Completo | ${formatK(CONFIG.PRICES.NEON.FULL)}`;
            document.getElementById("btn-neon-cor").innerText = `Apenas Cor | ${formatK(CONFIG.PRICES.NEON.COLOR)}`;
        },

        updateFullTuningTexts() {
            const sumValues = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);

            const carPrices = CONFIG.PRICES.PARTS.carros;
            const carTotal = sumValues(carPrices);
            const carSemBlindagem = carTotal - carPrices.blindagem;
            document.getElementById("btn-carro-full-com").innerText = `Com Blindagem (${formatK(carTotal)})`;
            document.getElementById("btn-carro-full-sem").innerText = `Sem Blindagem (${formatK(carSemBlindagem)})`;

            const heliPrices = CONFIG.PRICES.PARTS.heli;
            const heliTotal = sumValues(heliPrices);
            const heliSemBlindagem = heliTotal - heliPrices.blindagem;
            document.getElementById("btn-heli-full-com").innerText = `Com Blindagem (${formatK(heliTotal)})`;
            document.getElementById("btn-heli-full-sem").innerText = `Sem Blindagem (${formatK(heliSemBlindagem)})`;

            const truckPrices = CONFIG.PRICES.PARTS.caminhao;
            const truckTotal = sumValues(truckPrices);
            const truckSemBlindagem = truckTotal - truckPrices.blindagem;
            document.getElementById("btn-caminhao-full-com").innerText = `Com Blindagem (${formatK(truckTotal)})`;
            document.getElementById("btn-caminhao-full-sem").innerText = `Sem Blindagem (${formatK(truckSemBlindagem)})`;
        },

        bindEvents() {
            this.elements.tabs.btnCar.onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.SET_TAB, payload: CONFIG.TABS.CAR });
            this.elements.tabs.btnHeli.onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.SET_TAB, payload: CONFIG.TABS.HELI });
            this.elements.tabs.btnTruck.onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.SET_TAB, payload: CONFIG.TABS.TRUCK });

            ["carros", "heli", "caminhao"].forEach(category => {
                Object.keys(CONFIG.PRICES.PARTS[category]).forEach(part => {
                    let prefix = "btn-carro-";
                    if(category === "heli") prefix = "btn-heli-";
                    if(category === "caminhao") prefix = "btn-caminhao-";

                    const btn = document.getElementById(`${prefix}${part}`);
                    if (btn) {
                        btn.onclick = () => this.store.dispatch({
                            type: CONFIG.ACTIONS.TOGGLE_PART,
                            payload: { category, part }
                        });
                    }
                });
            });

            document.getElementById("limpar-melhorias-carros").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.CLEAR_CATEGORY, payload: CONFIG.TABS.CAR });
            document.getElementById("limpar-melhorias-heli").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.CLEAR_CATEGORY, payload: CONFIG.TABS.HELI });
            document.getElementById("limpar-melhorias-caminhao").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.CLEAR_CATEGORY, payload: CONFIG.TABS.TRUCK });

            const bindPreset = (id, tab, withArmor) => {
                document.getElementById(id).onclick = () => this.store.dispatch({
                    type: CONFIG.ACTIONS.APPLY_PRESET,
                    payload: { targetTab: tab, withArmor }
                });
            };
            bindPreset("btn-carro-full-com", CONFIG.TABS.CAR, true);
            bindPreset("btn-carro-full-sem", CONFIG.TABS.CAR, false);
            bindPreset("btn-heli-full-com", CONFIG.TABS.HELI, true);
            bindPreset("btn-heli-full-sem", CONFIG.TABS.HELI, false);
            bindPreset("btn-caminhao-full-com", CONFIG.TABS.TRUCK, true);
            bindPreset("btn-caminhao-full-sem", CONFIG.TABS.TRUCK, false);

            document.getElementById("btn-mod-add").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.MODIFY_COUNT, payload: 1 });
            document.getElementById("btn-mod-remove").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.MODIFY_COUNT, payload: -1 });
            document.getElementById("btn-mod-clear").onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.CLEAR_MODS });

            this.elements.display.repairBtn.onclick = () => this.store.dispatch({ type: CONFIG.ACTIONS.TOGGLE_REPAIR });

            const bindRadio = (id, group, value) => {
                document.getElementById(id).onclick = () => this.store.dispatch({
                    type: CONFIG.ACTIONS.SET_RADIO,
                    payload: { group, value }
                });
            };
            bindRadio("btn-xenon-completo", "xenon", "completo");
            bindRadio("btn-xenon-cor", "xenon", "cor");
            bindRadio("btn-neon-completo", "neon", "completo");
            bindRadio("btn-neon-cor", "neon", "cor");

            [5, 10, 15].forEach(val => {
                this.elements.discounts[val].onclick = () => this.store.dispatch({
                    type: CONFIG.ACTIONS.SET_DISCOUNT,
                    payload: val / 100
                });
            });

            this.elements.actions.btnReset.onclick = () => this.showModal();
            this.elements.modal.btnCancel.onclick = () => this.hideModal();
            this.elements.modal.overlay.onclick = () => this.hideModal();
            this.elements.modal.btnConfirm.onclick = () => {
                this.store.dispatch({ type: CONFIG.ACTIONS.RESET_ALL });
                this.hideModal();
                this.showToast("Orçamento zerado.");
            };
        },

        showModal() {
            this.elements.modal.overlay.classList.add("ativo");
            this.elements.modal.box.classList.add("ativo");
        },

        hideModal() {
            this.elements.modal.overlay.classList.remove("ativo");
            this.elements.modal.box.classList.remove("ativo");
        },

        showToast(msg) {
            const toast = document.getElementById("toast-notificacao");
            toast.innerText = msg;
            toast.classList.add("show");
            setTimeout(() => toast.classList.remove("show"), 2500);
        },

        render(state) {
            const activeTab = state.activeTab;
            const currentData = state.vehicles[activeTab];
            const result = Calculator.calculate(state);

            this.elements.tabs.btnCar.classList.toggle("ativo", activeTab === CONFIG.TABS.CAR);
            this.elements.tabs.btnHeli.classList.toggle("ativo", activeTab === CONFIG.TABS.HELI);
            this.elements.tabs.btnTruck.classList.toggle("ativo", activeTab === CONFIG.TABS.TRUCK);

            this.elements.tabs.contentCar.classList.toggle("ativo", activeTab === CONFIG.TABS.CAR);
            this.elements.tabs.contentHeli.classList.toggle("ativo", activeTab === CONFIG.TABS.HELI);
            this.elements.tabs.contentTruck.classList.toggle("ativo", activeTab === CONFIG.TABS.TRUCK);

            const hasXenon = activeTab === CONFIG.TABS.CAR || activeTab === CONFIG.TABS.TRUCK;
            const hasNeon = activeTab === CONFIG.TABS.CAR;

            this.elements.containers.xenon.classList.toggle("escondido", !hasXenon);
            this.elements.containers.neon.classList.toggle("escondido", !hasNeon);

            const updateButtons = (category, prefix) => {
                if (state.vehicles[category] && state.vehicles[category].selections) {
                    Object.entries(state.vehicles[category].selections).forEach(([part, isSelected]) => {
                        const btn = document.getElementById(`${prefix}${part}`);
                        if (btn) {
                            btn.classList.toggle("ativo", isSelected);
                            btn.setAttribute("aria-pressed", isSelected);
                        }
                    });
                }
            };
            updateButtons(CONFIG.TABS.CAR, "btn-carro-");
            updateButtons(CONFIG.TABS.HELI, "btn-heli-");
            updateButtons(CONFIG.TABS.TRUCK, "btn-caminhao-");

            const checkPreset = (category) => {
                const sel = state.vehicles[category].selections;
                const parts = Object.keys(CONFIG.PRICES.PARTS[category]);
                if (parts.length === 0) return { full: false, semi: false };

                const full = parts.every(p => sel[p]);
                const semi = parts.every(p => p.includes("blindagem") ? !sel[p] : sel[p]);
                return { full, semi };
            };

            const carPreset = checkPreset(CONFIG.TABS.CAR);
            document.getElementById("btn-carro-full-com").classList.toggle("ativo", carPreset.full);
            document.getElementById("btn-carro-full-sem").classList.toggle("ativo", carPreset.semi);

            const heliPreset = checkPreset(CONFIG.TABS.HELI);
            document.getElementById("btn-heli-full-com").classList.toggle("ativo", heliPreset.full);
            document.getElementById("btn-heli-full-sem").classList.toggle("ativo", heliPreset.semi);

            const truckPreset = checkPreset(CONFIG.TABS.TRUCK);
            document.getElementById("btn-caminhao-full-com").classList.toggle("ativo", truckPreset.full);
            document.getElementById("btn-caminhao-full-sem").classList.toggle("ativo", truckPreset.semi);

            this.elements.display.modCount.innerText = currentData.modCount;
            this.elements.display.repairBtn.classList.toggle("ativo", currentData.repair);

            document.getElementById("btn-xenon-completo").classList.toggle("ativo", currentData.xenon === "completo");
            document.getElementById("btn-xenon-cor").classList.toggle("ativo", currentData.xenon === "cor");
            document.getElementById("btn-neon-completo").classList.toggle("ativo", currentData.neon === "completo");
            document.getElementById("btn-neon-cor").classList.toggle("ativo", currentData.neon === "cor");

            this.elements.discounts[5].classList.toggle("ativo", state.discount === 0.05);
            this.elements.discounts[10].classList.toggle("ativo", state.discount === 0.10);
            this.elements.discounts[15].classList.toggle("ativo", state.discount === 0.15);

            this.elements.display.total.innerText = formatCurrency(result.total);
            const listEl = this.elements.display.list;
            listEl.innerHTML = "";

            if (result.items.length === 0 && result.discountValue === 0) {
                listEl.innerHTML = '<li class="vazio">Nenhum serviço selecionado.</li>';
            } else {
                result.items.forEach(item => {
                    const li = document.createElement("li");
                    li.innerText = item;
                    listEl.appendChild(li);
                });

                if (result.discountValue > 0) {
                    const liDisc = document.createElement("li");
                    liDisc.className = "item-desconto";
                    liDisc.innerText = `Desconto (${state.discount * 100}%): -${formatCurrency(result.discountValue)}`;
                    listEl.appendChild(liDisc);
                }
                listEl.scrollTop = listEl.scrollHeight;
            }
        }
    };

    class Store {
        constructor() {
            this.state = this.load() || this.getInitialState();
            this.listeners = [];
            this.saveDebounced = debounce(this.save.bind(this), CONFIG.DEBOUNCE_MS);
        }

        getInitialState() {
            const createVehicleState = (cat) => ({
                selections: Object.keys(CONFIG.PRICES.PARTS[cat]).reduce((acc, key) => {
                    acc[key] = false;
                    return acc;
                }, {}),
                repair: false,
                modCount: 0,
                xenon: null,
                neon: null
            });

            return {
                activeTab: CONFIG.TABS.CAR,
                discount: 0,
                vehicles: {
                    [CONFIG.TABS.CAR]: createVehicleState(CONFIG.TABS.CAR),
                    [CONFIG.TABS.HELI]: createVehicleState(CONFIG.TABS.HELI),
                    [CONFIG.TABS.TRUCK]: createVehicleState(CONFIG.TABS.TRUCK)
                }
            };
        }

        getState() {
            return this.state;
        }

        dispatch(action) {
            const activeVeh = this.state.vehicles[this.state.activeTab];

            switch (action.type) {
                case CONFIG.ACTIONS.SET_TAB:
                    this.state.activeTab = action.payload;
                    break;

                case CONFIG.ACTIONS.TOGGLE_PART:
                    const { category, part } = action.payload;
                    if (this.state.vehicles[category].selections[part] === undefined) {
                        this.state.vehicles[category].selections[part] = false;
                    }
                    this.state.vehicles[category].selections[part] = !this.state.vehicles[category].selections[part];
                    break;

                case CONFIG.ACTIONS.SET_RADIO:
                    const { group, value } = action.payload;
                    activeVeh[group] = (activeVeh[group] === value) ? null : value;
                    break;

                case CONFIG.ACTIONS.MODIFY_COUNT:
                    const newCount = activeVeh.modCount + action.payload;
                    activeVeh.modCount = Math.max(0, newCount);
                    break;

                case CONFIG.ACTIONS.CLEAR_MODS:
                    activeVeh.modCount = 0;
                    break;

                case CONFIG.ACTIONS.TOGGLE_REPAIR:
                    activeVeh.repair = !activeVeh.repair;
                    break;

                case CONFIG.ACTIONS.APPLY_PRESET:
                    const { targetTab, withArmor } = action.payload;
                    Object.keys(CONFIG.PRICES.PARTS[targetTab]).forEach(key => {
                        if (key.includes("blindagem")) {
                            this.state.vehicles[targetTab].selections[key] = withArmor;
                        } else {
                            this.state.vehicles[targetTab].selections[key] = true;
                        }
                    });
                    break;

                case CONFIG.ACTIONS.CLEAR_CATEGORY:
                    Object.keys(this.state.vehicles[action.payload].selections).forEach(key => {
                        this.state.vehicles[action.payload].selections[key] = false;
                    });
                    break;

                case CONFIG.ACTIONS.SET_DISCOUNT:
                    this.state.discount = (this.state.discount === action.payload) ? 0 : action.payload;
                    break;

                case CONFIG.ACTIONS.RESET_ALL:
                    this.state = this.getInitialState();
                    break;
            }
            this.notify();
            this.saveDebounced();
        }

        subscribe(listener) {
            this.listeners.push(listener);
        }

        notify() {
            this.listeners.forEach(listener => listener(this.state));
        }

        save() {
            try {
                localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.state));
            } catch (e) {
                console.error("Storage error:", e);
            }
        }

        load() {
            try {
                const stored = localStorage.getItem(CONFIG.STORAGE_KEY);
                return stored ? JSON.parse(stored) : null;
            } catch (e) {
                return null;
            }
        }
    }

    const appStore = new Store();
    appStore.subscribe(state => UI.render(state));
    UI.init(appStore);
});