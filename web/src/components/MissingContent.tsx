import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

type Props = {
  backTo: string;
  label: string;
};

export default function MissingContent({ backTo, label }: Props) {
  return (
    <>
      <Link to={backTo} className="inline-flex items-center gap-1 text-xs text-muted">
        <ArrowLeft className="h-4 w-4" />
        返回{label}列表
      </Link>
      <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
        <p className="text-lg font-bold">没有找到这条内容</p>
        <p className="mt-2 text-xs text-muted">它可能已被移动或删除。</p>
      </div>
    </>
  );
}
