import { Archive, ClipboardList, Info, ListChecks, PieChart, Snowflake, Trash2 } from 'lucide-react';
import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons = [
  <Archive className="size-4" key="0" />,
  <ListChecks className="size-4" key="1" />,
  <PieChart className="size-4" key="2" />,
  <Trash2 className="size-4" key="3" />,
  <Snowflake className="size-4" key="4" />,
  <ClipboardList className="size-4" key="5" />,
  <Info className="size-4" key="6" />,
];
const nav = config.nav.map((item, idx) => ({ ...item, icon: icons[idx] }));

mountApp({ ...config, nav }, <App />);
