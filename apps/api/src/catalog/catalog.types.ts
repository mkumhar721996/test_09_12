export interface Project {
  id: string;
  name: string;
  archived: boolean;
}

export interface Component {
  id: string;
  projectId: string;
  name: string;
  archived: boolean;
}

export interface ProjectWithComponents extends Project {
  components: Component[];
}

export interface CatalogOption {
  id: string;
  name: string;
  components: { id: string; name: string }[];
}

export interface ComponentDetail extends Component {
  projectName: string;
}

export interface CatalogErrors {
  name?: string;
  projectId?: string;
}
